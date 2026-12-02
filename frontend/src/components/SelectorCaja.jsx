import { User, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { esRolAdmin } from '../utils/roles'

/** Solo ADMIN: alterna entre su propia caja y el total de todas las cajas. */
const SelectorCaja = ({ todas, onChange, className = '' }) => {
  const { user } = useAuth()
  if (!esRolAdmin(user?.rol)) return null

  const opcion = (valor, Icono, texto) => (
    <button
      type="button"
      onClick={() => onChange(valor)}
      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
        todas === valor ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'
      }`}
    >
      <Icono size={16} />
      {texto}
    </button>
  )

  return (
    <div
      className={`flex w-full sm:w-fit rounded-xl border border-gray-200 bg-white p-1 shadow-sm print:hidden ${className}`}
    >
      {opcion(false, User, 'Mi caja')}
      {opcion(true, Users, 'Todas las cajas')}
    </div>
  )
}

export default SelectorCaja
