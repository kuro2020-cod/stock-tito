import { useState } from 'react'
import { Printer, X } from 'lucide-react'
import TicketModal from './TicketModal'
import { prepararHtmlTicket } from '../utils/imprimirTicket'
import { parsePagosDesglose } from '../utils/movimientosPromo'

const fmtMoney = (n) =>
  `$${Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const fmtCant = (n) =>
  Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 3 })

function textoPago(venta) {
  if (venta.metodo_pago === 'mixto') {
    const pagos = parsePagosDesglose(venta)
    if (pagos && typeof pagos === 'object') {
      const partes = Object.entries(pagos)
        .filter(([, v]) => Number(v) > 0)
        .map(([k, v]) => `${k} ${fmtMoney(v)}`)
      if (partes.length) return partes.join(' · ')
    }
  }
  return venta.metodo_pago ? String(venta.metodo_pago) : '—'
}

function ticketDesdeVenta(venta) {
  const lineas = venta._lineas || []
  const pagosRaw = parsePagosDesglose(venta)
  const pagos = pagosRaw
    ? Object.entries(pagosRaw)
        .filter(([, v]) => Number(v) > 0)
        .map(([metodo, monto]) => ({ metodo, monto: Number(monto) }))
    : []
  return {
    numero: venta._numeroVenta,
    fecha: venta.fecha,
    items: lineas.map((l) => ({
      nombre: l.producto_nombre,
      cantidad: Number(l.cantidad),
      precio: Number(l.precio_unitario),
      subtotal: Math.round(Number(l.cantidad) * Number(l.precio_unitario) * 100) / 100
    })),
    total: venta._importeVenta,
    metodo: venta.metodo_pago,
    pagos,
    cajero: venta.usuario,
    motivo: lineas.some((l) => /pedidos\s*ya/i.test(String(l.motivo || ''))) ? 'Pedidos Ya' : ''
  }
}

export default function VentaDetalleModal({ venta, onClose }) {
  const [ticketHtml, setTicketHtml] = useState(null)
  const [imprimiendo, setImprimiendo] = useState(false)
  const [error, setError] = useState('')
  if (!venta) return null

  const lineas = venta._lineas || []
  const cuando = new Date(venta.fecha)
  const fecha = Number.isNaN(cuando.getTime())
    ? '—'
    : cuando.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const hora = Number.isNaN(cuando.getTime())
    ? '—'
    : cuando.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })

  const imprimir = async () => {
    setImprimiendo(true)
    setError('')
    try {
      const html = await prepararHtmlTicket(ticketDesdeVenta(venta), null, { forzar: true })
      if (!html) {
        setError('La impresión de tickets está desactivada en Sistema.')
        return
      }
      setTicketHtml(html)
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo armar el ticket')
    } finally {
      setImprimiendo(false)
    }
  }

  return (
    <>
      <div
        className="modal-scrim fixed inset-0 z-[100] flex items-center justify-center p-4"
        role="presentation"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 dark:border-slate-700"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">VENTA Nº {venta._numeroVenta}</h3>
              <p className="text-sm text-slate-200 mt-1">
                {fecha} · {hora}
                {venta.usuario ? ` · ${venta.usuario}` : ''}
              </p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10" aria-label="Cerrar">
              <X size={18} />
            </button>
          </div>

          <div className="px-5 py-4 space-y-3 max-h-[60vh] overflow-y-auto">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Pago: <strong className="text-slate-900 dark:text-slate-100">{textoPago(venta)}</strong>
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="py-1">Producto</th>
                  <th className="py-1 text-right">Cant.</th>
                  <th className="py-1 text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                {lineas.map((l) => (
                  <tr key={l.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-2">
                      {l.producto_nombre}
                      {l.promo_nombre ? (
                        <span className="block text-[11px] text-violet-700">{l.promo_nombre}</span>
                      ) : null}
                    </td>
                    <td className="py-2 text-right tabular-nums">{fmtCant(l.cantidad)}</td>
                    <td className="py-2 text-right tabular-nums">
                      {fmtMoney(Number(l.cantidad) * Number(l.precio_unitario))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-right font-semibold tabular-nums">Total {fmtMoney(venta._importeVenta)}</p>
            {error && <p className="text-sm text-red-700">{error}</p>}
          </div>

          <div className="px-5 py-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium dark:border-slate-600 dark:text-slate-200"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={imprimir}
              disabled={imprimiendo}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Printer size={18} />
              {imprimiendo ? 'Armando…' : 'Imprimir ticket'}
            </button>
          </div>
        </div>
      </div>
      {ticketHtml && <TicketModal html={ticketHtml} onClose={() => setTicketHtml(null)} />}
    </>
  )
}
