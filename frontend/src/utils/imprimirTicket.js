import { ticketConfigAPI } from '../services/api'

const CACHE_KEY = 'stock-ticket-config'
const DESTINO_KEY = 'stock-ticket-destino'

const METODOS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  fiado: 'Fiado',
  mixto: 'Varios'
}

export const VENTA_TICKET_PRUEBA = {
  numero: 1001,
  items: [
    { nombre: 'Café con leche', cantidad: 2, precio: 1200, subtotal: 2400 },
    { nombre: 'Medialuna', cantidad: 1, precio: 800, subtotal: 800 }
  ],
  total: 3200,
  metodo: 'efectivo',
  pagos: [{ metodo: 'efectivo', monto: 3200 }],
  cajero: 'García, Ana',
  motivo: 'Venta registrada',
  clienteFiado: null
}

export function configTicketEnCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

export function guardarConfigTicketCache(cfg) {
  if (!cfg || typeof cfg !== 'object') return
  localStorage.setItem(CACHE_KEY, JSON.stringify(cfg))
}

/** `local`: impresora de esta PC. `servidor`: la de la PC donde está instalado el sistema. */
export function destinoImpresion() {
  return localStorage.getItem(DESTINO_KEY) === 'servidor' ? 'servidor' : 'local'
}

export function guardarDestinoImpresion(valor) {
  localStorage.setItem(DESTINO_KEY, valor === 'servidor' ? 'servidor' : 'local')
}

function imprimirEnEstaPc(html) {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(iframe)
  const win = iframe.contentWindow
  const doc = win.document
  doc.open()
  doc.write(html)
  doc.close()
  const limpiar = () => setTimeout(() => iframe.remove(), 400)
  win.onafterprint = limpiar
  setTimeout(() => {
    try {
      win.focus()
      win.print()
    } catch {
      limpiar()
    }
  }, 150)
  setTimeout(limpiar, 20000)
}

export async function enviarTicketAImpresora(html) {
  if (destinoImpresion() === 'servidor') {
    await ticketConfigAPI.imprimir(html)
    return 'servidor'
  }
  imprimirEnEstaPc(html)
  return 'local'
}

const fmtMoney = (n) =>
  `$${Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function fmtCant(n) {
  const x = Number(n)
  if (!Number.isFinite(x)) return ''
  if (Math.abs(x - Math.round(x)) < 0.0001) return String(Math.round(x))
  return x.toLocaleString('es-AR', { maximumFractionDigits: 3 })
}

function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function fechaHora(cfg, fechaOrigen) {
  const ahora = fechaOrigen ? new Date(fechaOrigen) : new Date()
  if (Number.isNaN(ahora.getTime())) return fechaHora(cfg)
  const fecha = ahora.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })
  const hora = ahora.toLocaleTimeString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: '2-digit',
    minute: '2-digit'
  })
  const partes = []
  if (cfg.mostrar_fecha !== false) partes.push(fecha)
  if (cfg.mostrar_hora !== false) partes.push(hora)
  return partes.join('  ')
}

function parseRecibido(raw) {
  if (raw == null || String(raw).trim() === '') return null
  const n = parseFloat(String(raw).trim().replace(',', '.'))
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100) / 100
}

export function armarHtmlTicket(cfg, venta, extra = {}) {
  const ancho = Number(cfg?.ancho_mm) === 58 ? 58 : 80
  const titulo = String(cfg?.nombre_negocio || '').trim() || 'Ticket'
  const lineas = Array.isArray(venta?.items) ? venta.items : []
  const total = Number(venta?.total || 0)
  let pagos = Array.isArray(venta?.pagos) ? venta.pagos.filter((p) => p?.metodo) : []
  if (pagos.length === 0 && venta?.metodo) {
    pagos = [{ metodo: venta.metodo, monto: total }]
  }
  const soloEfectivo = pagos.length === 1 && pagos[0].metodo === 'efectivo'
  const recibido = soloEfectivo ? parseRecibido(extra?.recibido) : null
  const vuelto = recibido != null ? Math.round((recibido - total) * 100) / 100 : null
  const cuando = fechaHora(cfg || {}, venta?.fecha)

  const filas = lineas
    .map((it) => {
      const nombre = escapar(it.nombre || 'Producto')
      const cant = fmtCant(it.cantidad)
      const precio = fmtMoney(it.precio)
      const sub = fmtMoney(it.subtotal)
      return `<tr><td class="nom" colspan="2">${nombre}</td></tr>
        <tr><td class="det">${escapar(cant)} x ${precio}</td><td class="imp">${sub}</td></tr>`
    })
    .join('')

  const pagosHtml =
    cfg?.mostrar_metodo_pago === false
      ? ''
      : pagos
          .map(
            (p) =>
              `<tr><td>${escapar(METODOS[p.metodo] || p.metodo || 'Pago')}</td><td class="imp">${fmtMoney(p.monto)}</td></tr>`
          )
          .join('')

  const bloques = [
    cfg?.direccion ? `<p class="cen">${escapar(cfg.direccion)}</p>` : '',
    cfg?.telefono ? `<p class="cen">Tel. ${escapar(cfg.telefono)}</p>` : '',
    cfg?.cuit ? `<p class="cen">CUIT ${escapar(cfg.cuit)}</p>` : '',
    cuando ? `<p class="cen">${escapar(cuando)}</p>` : '',
    cfg?.mostrar_numero !== false && venta?.numero != null
      ? `<p class="cen">Ticket Nº ${escapar(venta.numero)}</p>`
      : '',
    cfg?.mostrar_cajero !== false && venta?.cajero
      ? `<p class="cen">Cajero: ${escapar(venta.cajero)}</p>`
      : '',
    venta?.motivo && /pedidos\s*ya/i.test(String(venta.motivo))
      ? `<p class="cen">Pedidos Ya</p>`
      : '',
    venta?.clienteFiado ? `<p class="cen">Fiado: ${escapar(venta.clienteFiado)}</p>` : ''
  ]
    .filter(Boolean)
    .join('')

  const pie = String(cfg?.leyenda_pie || '').trim()

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapar(titulo)}</title>
  <style>
    @page { size: ${ancho}mm auto; margin: 3mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; color: #000; }
    body {
      width: ${ancho - 8}mm;
      font-family: "Courier New", ui-monospace, monospace;
      font-size: ${ancho === 58 ? 11 : 12}px;
      line-height: 1.35;
    }
    h1 { font-size: ${ancho === 58 ? 14 : 16}px; text-align: center; margin: 0 0 4px; letter-spacing: 0.02em; }
    p { margin: 0; }
    .cen { text-align: center; }
    .sep { border: none; border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 1px 0; }
    .nom { font-weight: 700; padding-top: 4px; }
    .det { color: #000; }
    .imp { text-align: right; white-space: nowrap; font-weight: 700; }
    .total td { font-size: ${ancho === 58 ? 13 : 15}px; font-weight: 700; padding-top: 4px; }
    .pie { text-align: center; margin-top: 8px; }
  </style>
</head>
<body>
  <h1>${escapar(titulo)}</h1>
  ${bloques}
  <hr class="sep" />
  <table>${filas || '<tr><td>Sin ítems</td></tr>'}</table>
  <hr class="sep" />
  <table>
    <tr class="total"><td>TOTAL</td><td class="imp">${fmtMoney(total)}</td></tr>
    ${pagosHtml}
    ${recibido != null ? `<tr><td>Recibido</td><td class="imp">${fmtMoney(recibido)}</td></tr>` : ''}
    ${vuelto != null && vuelto >= 0 ? `<tr><td>Vuelto</td><td class="imp">${fmtMoney(vuelto)}</td></tr>` : ''}
  </table>
  ${pie ? `<p class="pie">${escapar(pie)}</p>` : ''}
</body>
</html>`
}

/** Arma el ticket para mostrarlo en el modal. Null si la impresión automática está apagada. */
export async function prepararHtmlTicket(ventaApi, extra, { forzar = false } = {}) {
  let cfg = configTicketEnCache()
  try {
    const { data } = await ticketConfigAPI.get()
    if (data) {
      cfg = data
      guardarConfigTicketCache(data)
    }
  } catch {
    /* se usa la última config guardada en este navegador */
  }
  if (!cfg) cfg = { imprimir_automatico: true, ancho_mm: 80, mostrar_fecha: true, mostrar_hora: true }
  if (!forzar && cfg.imprimir_automatico === false) return null
  return armarHtmlTicket(cfg, ventaApi?.ticket || ventaApi, extra)
}
