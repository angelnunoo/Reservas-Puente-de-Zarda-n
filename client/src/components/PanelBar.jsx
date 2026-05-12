import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useReservas } from '../context/ReservasContext'
import ListaReservas from './ListaReservas'
import PlanoMesas from './PlanoMesas'
import SelectorZona from './SelectorZona'
import { ZONAS } from '../shared/types'

const PanelBar = () => {
  const { obtenerReservasPorFecha, optimizarMesas, distribucion, loading, error, limpiarError } = useReservas()
  const [fechaSeleccionada, setFechaSeleccionada] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [zonaSeleccionada, setZonaSeleccionada] = useState(ZONAS.TERRAZA)
  const [reservasDia, setReservasDia] = useState([])
  const [mostrandoPlano, setMostrandoPlano] = useState(false)
  const [turnoSeleccionado, setTurnoSeleccionado] = useState('completo')

  const turnos = [
    { id: 'completo', nombre: 'Toda la noche', horaInicio: '18:00', horaFin: '23:59' },
    { id: 'primero', nombre: 'Turno 18:00-20:30', horaInicio: '18:00', horaFin: '20:30' },
    { id: 'segundo', nombre: 'Turno 20:30-23:00', horaInicio: '20:30', horaFin: '23:00' }
  ]

  useEffect(() => {
    cargarReservas()
  }, [fechaSeleccionada, zonaSeleccionada])

  const cargarReservas = async () => {
    try {
      const reservas = await obtenerReservasPorFecha(fechaSeleccionada, zonaSeleccionada)
      setReservasDia(reservas)
    } catch (error) {
      console.error('Error al cargar reservas:', error)
    }
  }

  const handleOptimizarMesas = async () => {
    try {
      const turno = turnos.find(t => t.id === turnoSeleccionado)
      await optimizarMesas(fechaSeleccionada, zonaSeleccionada, turno.horaInicio, turno.horaFin)
      setMostrandoPlano(true)
    } catch (error) {
      console.error('Error al optimizar mesas:', error)
    }
  }

  const turnoActual = turnos.find(t => t.id === turnoSeleccionado)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Panel de Control</h1>
              <p className="text-sm text-gray-600">Sistema de Reservas - Terraza</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">Fecha actual</p>
                <p className="text-lg font-semibold text-gray-900">
                  {format(new Date(fechaSeleccionada), "d 'de' MMMM", { locale: es })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Columna izquierda - Lista de reservas */}
          <div className="lg:col-span-1">
            <div className="card p-4">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Reservas del día</h2>
                
                {/* Selector de fecha */}
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={fechaSeleccionada}
                    onChange={(e) => setFechaSeleccionada(e.target.value)}
                    className="input"
                  />
                </div>

                {/* Selector de zona */}
                <div className="mb-3">
                  <SelectorZona
                    zonaSeleccionada={zonaSeleccionada}
                    onZonaChange={setZonaSeleccionada}
                  />
                </div>

                {/* Selector de turno */}
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Turno a analizar
                  </label>
                  <select
                    value={turnoSeleccionado}
                    onChange={(e) => setTurnoSeleccionado(e.target.value)}
                    className="input"
                  >
                    {turnos.map(turno => (
                      <option key={turno.id} value={turno.id}>
                        {turno.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Lista de reservas */}
              <div className="border-t border-gray-200 pt-3">
                <ListaReservas 
                  reservas={reservasDia}
                  loading={loading}
                  onActualizar={cargarReservas}
                />
              </div>
            </div>
          </div>

          {/* Zona principal */}
          <div className="lg:col-span-3">
            <div className="card p-6">
              {/* Encabezado principal */}
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Distribución de Mesas - {zonaSeleccionada === 'terraza' ? 'Terraza' : 'Interior'}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {turnoActual.nombre}
                  </p>
                </div>

                <button
                  onClick={handleOptimizarMesas}
                  disabled={loading}
                  className="btn btn-primary text-lg px-6 py-3"
                >
                  {loading ? 'Procesando...' : 'Colocar mesas'}
                </button>
              </div>

              {/* Error */}
              {error && (
                <div className="mb-4 p-4 bg-danger-50 border border-danger-200 rounded-lg">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-danger-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-danger-800">{error}</p>
                      <button
                        onClick={limpiarError}
                        className="text-sm text-danger-600 underline mt-1"
                      >
                        Cerrar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Plano de mesas */}
              {mostrandoPlano && distribucion ? (
                <PlanoMesas 
                  distribucion={distribucion}
                  turno={turnoActual}
                />
              ) : (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Sin distribución calculada
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Pulsa "Colocar mesas" para generar una propuesta de distribución optimizada
                  </p>
                  <div className="grid grid-cols-3 gap-4 max-w-md mx-auto text-sm">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary-600">{reservasDia.length}</div>
                      <div className="text-gray-600">Reservas totales</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-success-600">
                        {reservasDia.reduce((sum, r) => sum + r.personas, 0)}
                      </div>
                      <div className="text-gray-600">Personas totales</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-warning-600">9</div>
                      <div className="text-gray-600">Mesas disponibles</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PanelBar
