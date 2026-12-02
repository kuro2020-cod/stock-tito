import { useState } from 'react'
import { Printer } from 'lucide-react'
import { destinoImpresion, guardarDestinoImpresion } from '../utils/imprimirTicket'

const OPCIONES = [
  {
    id: 'local',
    titulo: 'Impresora de esta PC',
    texto: 'El ticket sale en la computadora donde estás. Tiene que ser la predeterminada de Windows en esta PC.'
  },
  {
    id: 'servidor',
    titulo: 'Impresora de la PC principal',
    texto: 'El ticket sale en la PC donde está instalado el sistema, aunque la venta se haga desde otra computadora.'
  }
]

export default function Impresora() {
  const [destino, setDestino] = useState(() => destinoImpresion())
  const [aviso, setAviso] = useState('')

  const elegir = (valor) => {
    const siguiente = valor === 'servidor' ? 'servidor' : 'local'
    setDestino(siguiente)
    guardarDestinoImpresion(siguiente)
    setAviso('Listo. Esta computadora va a imprimir así.')
  }

  return (
    <div className="max-w-2xl">
      <div className="page-toolbar">
        <div>
          <h2 className="page-title">Impresora</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            La elección queda guardada solo en esta PC. En la otra computadora hay que elegirla de nuevo.
          </p>
        </div>
      </div>

      {aviso && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {aviso}
        </p>
      )}

      <div className="space-y-3">
        {OPCIONES.map((opcion) => {
          const activa = destino === opcion.id
          return (
            <button
              key={opcion.id}
              type="button"
              onClick={() => elegir(opcion.id)}
              className={`w-full text-left rounded-xl border p-4 transition-colors ${
                activa
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-start gap-3">
                <Printer size={20} className={activa ? 'text-emerald-700' : 'text-slate-400'} />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">{opcion.titulo}</span>
                  <span className="block mt-1 text-sm text-slate-600 dark:text-slate-300">{opcion.texto}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
