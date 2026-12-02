import { useEffect, useRef, useState } from 'react'
import { Printer, X } from 'lucide-react'
import { enviarTicketAImpresora } from '../utils/imprimirTicket'

export default function TicketModal({ html, onClose, titulo = 'Ticket de compra' }) {
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const cierreTimer = useRef(null)

  useEffect(() => () => clearTimeout(cierreTimer.current), [])

  if (!html) return null

  const imprimir = async () => {
    setEnviando(true)
    setAviso('')
    try {
      const modo = await enviarTicketAImpresora(html)
      setAviso(
        modo === 'servidor'
          ? 'Enviado a la impresora de la PC principal.'
          : 'Enviado a la impresora de esta PC.'
      )
      clearTimeout(cierreTimer.current)
      cierreTimer.current = setTimeout(onClose, 3000)
    } catch (error) {
      setAviso(
        error.response?.data?.error ||
          'No se pudo imprimir. La impresora de tickets tiene que ser la predeterminada de Windows.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div
      className="modal-scrim fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-modal-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-start justify-between gap-3">
          <div>
            <h3 id="ticket-modal-titulo" className="text-lg font-semibold flex items-center gap-2">
              <Printer size={20} />
              {titulo}
            </h3>
            <p className="text-sm text-slate-200 mt-1">Un toque en Imprimir y sale por la impresora.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 bg-slate-100 dark:bg-slate-950">
          <iframe
            title="Ticket"
            srcDoc={html}
            className="w-full h-[420px] bg-white border border-slate-200 rounded-xl"
          />
        </div>

        <div className="px-5 py-4 space-y-3 border-t border-slate-200 dark:border-slate-700">
          {aviso && <p className="text-sm text-slate-600 dark:text-slate-300">{aviso}</p>}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={imprimir}
              disabled={enviando}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Printer size={18} />
              {enviando ? 'Imprimiendo…' : 'Imprimir'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
