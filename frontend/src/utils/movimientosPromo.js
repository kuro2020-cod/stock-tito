/** Parsea pagos_desglose de un movimiento (objeto o JSON string). */
export function parsePagosDesglose(m) {
  if (!m?.pagos_desglose) return null
  if (typeof m.pagos_desglose === 'object') return m.pagos_desglose
  try {
    return JSON.parse(m.pagos_desglose)
  } catch {
    return null
  }
}

const round2 = (n) => Math.round(Number(n || 0) * 100) / 100

/**
 * Agrupa salidas de una misma promoción en una sola fila de vista.
 * El stock sigue descontándose por producto en la base; solo cambia la presentación.
 */
export function consolidarPromosEnMovimientos(lista) {
  const out = []
  const vistos = new Set()

  for (const m of lista || []) {
    const grupo = m.venta_grupo_id
    const promoId = m.promo_id != null && m.promo_id !== '' ? Number(m.promo_id) : null

    if (m.tipo === 'salida' && grupo && promoId) {
      const key = `${grupo}::${promoId}`
      if (vistos.has(key)) continue
      vistos.add(key)

      const hermanos = lista.filter(
        (x) =>
          x.tipo === 'salida' &&
          x.venta_grupo_id === grupo &&
          Number(x.promo_id) === promoId
      )
      const importe = round2(
        hermanos.reduce(
          (s, x) => s + Number(x.cantidad || 0) * Number(x.precio_unitario || 0),
          0
        )
      )
      const packs = Number(hermanos[0]?.promo_unidades) || 1
      const incluye = hermanos
        .map((x) => x.producto_nombre)
        .filter(Boolean)
        .join(' · ')

      const desglose = {}
      let tieneDesglose = false
      for (const h of hermanos) {
        const p = parsePagosDesglose(h)
        if (!p) continue
        tieneDesglose = true
        for (const [k, v] of Object.entries(p)) {
          desglose[k] = round2((desglose[k] || 0) + Number(v || 0))
        }
      }

      out.push({
        ...hermanos[0],
        id: hermanos[0].id,
        producto_nombre: hermanos[0].promo_nombre || 'Promoción',
        producto_codigo: 'PROMO',
        cantidad: packs,
        precio_unitario: packs > 0 ? round2(importe / packs) : importe,
        pagos_desglose: tieneDesglose ? desglose : hermanos[0].pagos_desglose,
        motivo: incluye ? `Incluye: ${incluye}` : hermanos[0].motivo || 'Venta promoción',
        _esPromoAgrupada: true,
        _importePromo: importe
      })
      continue
    }

    out.push(m)
  }

  return out
}

const round2Venta = (n) => Math.round(Number(n || 0) * 100) / 100

function armarFilaVenta(lineas) {
  const ordenadas = [...lineas].sort((a, b) => Number(a.id) - Number(b.id))
  const primera = ordenadas[0]
  const numero = Number(primera.id)
  const importe = round2Venta(
    ordenadas.reduce((s, x) => s + Number(x.cantidad || 0) * Number(x.precio_unitario || 0), 0)
  )
  const desglose = {}
  let tieneDesglose = false
  for (const linea of ordenadas) {
    const pagos = parsePagosDesglose(linea)
    if (!pagos) continue
    tieneDesglose = true
    for (const [k, v] of Object.entries(pagos)) {
      if (Number(v) > 0) desglose[k] = round2Venta((desglose[k] || 0) + Number(v))
    }
  }
  const metodos = [...new Set(ordenadas.map((l) => l.metodo_pago).filter(Boolean))]
  const metodo = tieneDesglose && Object.keys(desglose).length > 1
    ? 'mixto'
    : metodos.length === 1
      ? metodos[0]
      : metodos.length > 1
        ? 'mixto'
        : primera.metodo_pago
  const nombres = ordenadas.map((l) => l.producto_nombre).filter(Boolean).join(' ')
  return {
    ...primera,
    id: `venta-${numero}`,
    fecha: primera.fecha,
    tipo: 'salida',
    producto_nombre: `VENTA Nº ${numero}`,
    producto_codigo: '',
    cantidad: ordenadas.length,
    precio_unitario: null,
    metodo_pago: metodo,
    pagos_desglose: tieneDesglose ? desglose : primera.pagos_desglose,
    motivo: '',
    usuario: primera.usuario,
    _esVentaAgrupada: true,
    _lineas: ordenadas,
    _numeroVenta: numero,
    _importeVenta: importe,
    _busqueda: `venta ${numero} ${nombres} ${primera.usuario || ''}`.toLowerCase()
  }
}

/** Junta las líneas de una misma venta en una sola fila. El resto de movimientos queda igual. */
export function agruparVentasEnMovimientos(lista) {
  const otros = []
  const salidas = []
  for (const m of lista || []) {
    if (m?.tipo === 'salida') salidas.push(m)
    else otros.push(m)
  }

  const asc = [...salidas].sort(
    (a, b) => new Date(a.fecha) - new Date(b.fecha) || Number(a.id) - Number(b.id)
  )
  const grupos = []
  for (const m of asc) {
    if (m.venta_grupo_id) {
      const key = `g:${m.venta_grupo_id}`
      let grupo = grupos.find((g) => g.key === key)
      if (!grupo) {
        grupo = { key, lineas: [] }
        grupos.push(grupo)
      }
      grupo.lineas.push(m)
      continue
    }
    const t = new Date(m.fecha).getTime()
    const ultimo = grupos[grupos.length - 1]
    const tUltimo = ultimo ? new Date(ultimo.lineas[ultimo.lineas.length - 1].fecha).getTime() : 0
    const mismoTurno =
      ultimo &&
      !ultimo.key.startsWith('g:') &&
      ultimo.lineas[0].usuario === m.usuario &&
      ultimo.lineas[0].metodo_pago === m.metodo_pago &&
      Number.isFinite(t) &&
      Math.abs(t - tUltimo) <= 3000
    if (mismoTurno) ultimo.lineas.push(m)
    else grupos.push({ key: `s:${m.id}`, lineas: [m] })
  }

  const filas = [
    ...grupos.map((g) => armarFilaVenta(g.lineas)),
    ...otros
  ]
  filas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha) || Number(b.id) - Number(a.id))
  return filas
}
