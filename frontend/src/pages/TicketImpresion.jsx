import { useEffect, useMemo, useState } from 'react'
import { Printer, Save } from 'lucide-react'
import { ticketConfigAPI } from '../services/api'
import {
  VENTA_TICKET_PRUEBA,
  armarHtmlTicket,
  guardarConfigTicketCache
} from '../utils/imprimirTicket'
import TicketModal from '../components/TicketModal'

const VACIO = {
  nombre_negocio: '',
  direccion: '',
  telefono: '',
  cuit: '',
  leyenda_pie: 'Gracias por su compra',
  mostrar_fecha: true,
  mostrar_hora: true,
  mostrar_cajero: true,
  mostrar_metodo_pago: true,
  mostrar_numero: true,
  ancho_mm: 80,
  imprimir_automatico: true
}

const CHECKS = [
  ['mostrar_fecha', 'Fecha'],
  ['mostrar_hora', 'Hora'],
  ['mostrar_cajero', 'Cajero'],
  ['mostrar_numero', 'Número de ticket'],
  ['mostrar_metodo_pago', 'Método de pago'],
  ['imprimir_automatico', 'Imprimir solo al terminar la compra']
]

export default function TicketImpresion() {
  const [form, setForm] = useState(VACIO)
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  const [pruebaHtml, setPruebaHtml] = useState(null)

  useEffect(() => {
    let vivo = true
    ticketConfigAPI
      .get()
      .then(({ data }) => {
        if (!vivo || !data) return
        setForm({ ...VACIO, ...data, ancho_mm: Number(data.ancho_mm) === 58 ? 58 : 80 })
        guardarConfigTicketCache(data)
      })
      .catch((e) => {
        if (!vivo) return
        setMensaje({
          tipo: 'error',
          texto: e.response?.data?.error || 'No se pudo cargar la configuración del ticket'
        })
      })
      .finally(() => {
        if (vivo) setLoading(false)
      })
    return () => {
      vivo = false
    }
  }, [])

  const vista = useMemo(
    () => armarHtmlTicket(form, { ...VENTA_TICKET_PRUEBA, recibido: null }, { recibido: '5000' }),
    [form]
  )

  const setCampo = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const guardar = async () => {
    setMensaje(null)
    setGuardando(true)
    try {
      const { data } = await ticketConfigAPI.guardar(form)
      setForm({ ...VACIO, ...data, ancho_mm: Number(data.ancho_mm) === 58 ? 58 : 80 })
      guardarConfigTicketCache(data)
      setMensaje({ tipo: 'ok', texto: 'Listo. Las próximas ventas usan este ticket.' })
    } catch (e) {
      setMensaje({
        tipo: 'error',
        texto: e.response?.data?.error || 'No se pudo guardar'
      })
    } finally {
      setGuardando(false)
    }
  }

  const probar = () => {
    setPruebaHtml(armarHtmlTicket(form, VENTA_TICKET_PRUEBA, { recibido: '5000' }))
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Cargando ticket…</div>
  }

  return (
    <div className="max-w-5xl">
      <div className="page-toolbar">
        <div>
          <h2 className="page-title">Ticket de compra</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Al terminar una venta se abre el ticket. Dónde imprime cada PC se elige en Sistema → Impresora.
          </p>
        </div>
      </div>

      {mensaje && (
        <p
          className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
            mensaje.tipo === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {mensaje.texto}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Nombre del negocio</span>
            <input
              value={form.nombre_negocio}
              onChange={(e) => setCampo('nombre_negocio', e.target.value)}
              maxLength={80}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
              placeholder="Ej. Kiosco del centro"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Dirección</span>
            <input
              value={form.direccion}
              onChange={(e) => setCampo('direccion', e.target.value)}
              maxLength={120}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Teléfono</span>
              <input
                value={form.telefono}
                onChange={(e) => setCampo('telefono', e.target.value)}
                maxLength={40}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">CUIT</span>
              <input
                value={form.cuit}
                onChange={(e) => setCampo('cuit', e.target.value)}
                maxLength={20}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Mensaje al pie</span>
            <input
              value={form.leyenda_pie}
              onChange={(e) => setCampo('leyenda_pie', e.target.value)}
              maxLength={160}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
            />
          </label>
          <label className="block max-w-xs">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Ancho del papel</span>
            <select
              value={form.ancho_mm}
              onChange={(e) => setCampo('ancho_mm', Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-sm dark:bg-slate-950 dark:border-slate-600"
            >
              <option value={80}>80 mm</option>
              <option value={58}>58 mm</option>
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHECKS.map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setCampo(key, e.target.checked)}
                  className="accent-emerald-600"
                />
                {label}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" onClick={guardar} disabled={guardando} className="btn-primary">
              <Save size={18} />
              <span>{guardando ? 'Guardando…' : 'Guardar'}</span>
            </button>
            <button
              type="button"
              onClick={probar}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              <Printer size={18} />
              Probar impresión
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Vista previa</p>
          <iframe
            title="Vista previa del ticket"
            srcDoc={vista}
            className="w-full h-[560px] bg-white border border-slate-300 rounded-xl"
          />
        </div>
      </div>

      {pruebaHtml && (
        <TicketModal html={pruebaHtml} titulo="Prueba de ticket" onClose={() => setPruebaHtml(null)} />
      )}
    </div>
  )
}
