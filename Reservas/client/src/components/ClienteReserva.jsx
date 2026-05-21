import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, addDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { useReservas } from '../context/ReservasContext'
import { ZONAS, REGLAS_CAPACIDAD } from '../shared/types'

const ClienteReserva = () => {
  const { crearReserva, loading, error, limpiarError } = useReservas()
  
  const [formData, setFormData] = useState({
    fecha: format(new Date(), 'yyyy-MM-dd'),
    hora: '',
    personas: 2,
    zona: ZONAS.TERRAZA,
    nombre: '',
    apellidos: '',
    telefono: '',
    notas: ''
  })
  
  const [enviado, setEnviado] = useState(false)
  const [reservaCreada, setReservaCreada] = useState(null)

  // Generar horas disponibles (cada 30 minutos)
  const generarHoras = () => {
    const horas = []
    for (let i = 18; i <= 23; i++) {
      horas.push(`${i.toString().padStart(2, '0')}:00`)
      if (i < 23) {
        horas.push(`${i.toString().padStart(2, '0')}:30`)
      }
    }
    return horas
  }

  // Generar fechas disponibles (próximos 30 días)
  const generarFechas = () => {
    const fechas = []
    for (let i = 0; i < 30; i++) {
      const fecha = addDays(new Date(), i)
      fechas.push({
        value: format(fecha, 'yyyy-MM-dd'),
        label: format(fecha, "EEEE d 'de' MMMM", { locale: es }),
        esHoy: i === 0
      })
    }
    return fechas
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    limpiarError()
    
    try {
      const reserva = await crearReserva(formData)
      setReservaCreada(reserva)
      setEnviado(true)
    } catch (error) {
      console.error('Error al crear reserva:', error)
    }
  }

  const handleNuevaReserva = () => {
    setEnviado(false)
    setReservaCreada(null)
    setFormData({
      fecha: format(new Date(), 'yyyy-MM-dd'),
      hora: '',
      personas: 2,
      zona: ZONAS.TERRAZA,
      nombre: '',
      apellidos: '',
      telefono: '',
      notas: ''
    })
  }

  const getMesasNecesarias = (personas) => {
    const regla = REGLAS_CAPACIDAD.find(r => 
      personas >= r.min && personas <= r.max
    )
    return regla ? regla.mesas : 1
  }

  if (enviado && reservaCreada) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="card p-6 text-center">
            <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-2">¡Reserva Confirmada!</h2>
            
            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
              <h3 className="font-semibold text-gray-900 mb-3">Detalles de tu reserva:</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Fecha:</span>
                  <span className="font-medium">{format(new Date(reservaCreada.fecha), "d 'de' MMMM", { locale: es })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Hora:</span>
                  <span className="font-medium">{reservaCreada.hora}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Personas:</span>
                  <span className="font-medium">{reservaCreada.personas}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre:</span>
                  <span className="font-medium">{reservaCreada.nombre} {reservaCreada.apellidos}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Teléfono:</span>
                  <span className="font-medium">{reservaCreada.telefono}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Zona:</span>
                  <span className="font-medium">Terraza</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Código:</span>
                  <span className="font-medium text-primary-600">{reservaCreada.id}</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Te enviaremos un recordatorio. Presenta este código en el bar.
              </p>
              
              <button
                onClick={handleNuevaReserva}
                className="btn btn-primary w-full"
              >
                Hacer otra reserva
              </button>
              
              <Link
                to="/"
                className="btn btn-secondary w-full"
              >
                Volver al panel
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Volver al panel
          </Link>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Reservar en Terraza</h1>
          <p className="text-gray-600">
            Completa el formulario para hacer tu reserva
          </p>
        </div>

        {/* Formulario */}
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Fecha */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha
              </label>
              <select
                name="fecha"
                value={formData.fecha}
                onChange={handleInputChange}
                className="input"
                required
              >
                {generarFechas().map((fecha, index) => (
                  <option key={index} value={fecha.value}>
                    {fecha.label} {fecha.esHoy && '(Hoy)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Hora */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hora
              </label>
              <select
                name="hora"
                value={formData.hora}
                onChange={handleInputChange}
                className="input"
                required
              >
                <option value="">Selecciona una hora</option>
                {generarHoras().map(hora => (
                  <option key={hora} value={hora}>{hora}</option>
                ))}
              </select>
            </div>

            {/* Personas */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número de personas
              </label>
              <select
                name="personas"
                value={formData.personas}
                onChange={handleInputChange}
                className="input"
                required
              >
                {[1,2,3,4,5,6,7,8,9,10].map(num => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? 'persona' : 'personas'}
                    {num <= 4 && ` (1 mesa)`}
                    {num >= 5 && num <= 6 && ` (2 mesas)`}
                    {num >= 7 && ` (3 mesas)`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Las mesas se unen según el número de personas
              </p>
            </div>

            {/* Zona */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zona
              </label>
              <div className="p-3 bg-primary-50 border border-primary-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <span className="text-lg">☀️</span>
                  <span className="font-medium text-primary-900">Terraza</span>
                </div>
                <p className="text-sm text-primary-700 mt-1">
                  Espacio exterior con 9 mesas disponibles
                </p>
              </div>
            </div>

            {/* Datos personales */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Tus datos</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Tu nombre"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    name="apellidos"
                    value={formData.apellidos}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Tus apellidos"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Número de teléfono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notas especiales (opcional)
                  </label>
                  <textarea
                    name="notas"
                    value={formData.notas}
                    onChange={handleInputChange}
                    rows={3}
                    className="input"
                    placeholder="Alguna necesidad especial o celebración"
                  />
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="p-4 bg-danger-50 border border-danger-200 rounded-lg">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-danger-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-danger-800">
                      {Array.isArray(error) ? error.join(', ') : error}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Botones */}
            <div className="space-y-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full text-lg py-3"
              >
                {loading ? 'Procesando...' : 'Confirmar Reserva'}
              </button>
              
              <Link
                to="/"
                className="btn btn-secondary w-full"
              >
                Cancelar
              </Link>
            </div>
          </form>
        </div>

        {/* Info adicional */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">Información importante</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Las reservas tienen una duración de 2 horas</li>
            <li>• La terraza tiene capacidad para hasta 10 personas por grupo</li>
            <li>• Las mesas pueden unirse para grupos grandes</li>
            <li>• Te confirmaremos tu reserva por teléfono si lo proporcionas</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default ClienteReserva
