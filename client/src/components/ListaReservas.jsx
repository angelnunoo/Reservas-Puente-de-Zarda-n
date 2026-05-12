import React from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ESTADOS_RESERVA } from '../shared/types'

const ListaReservas = ({ reservas, loading, onActualizar }) => {
  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
        <p className="text-sm text-gray-600 mt-2">Cargando...</p>
      </div>
    )
  }

  if (reservas.length === 0) {
    return (
      <div className="text-center py-4">
        <div className="text-gray-400 mb-2">
          <svg className="mx-auto h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-sm text-gray-600">No hay reservas para este día</p>
      </div>
    )
  }

  // Ordenar reservas por hora
  const reservasOrdenadas = [...reservas].sort((a, b) => {
    return a.hora.localeCompare(b.hora)
  })

  const getEstadoColor = (estado) => {
    switch (estado) {
      case ESTADOS_RESERVA.CONFIRMADA:
        return 'bg-success-100 text-success-800'
      case ESTADOS_RESERVA.PENDIENTE:
        return 'bg-warning-100 text-warning-800'
      case ESTADOS_RESERVA.CANCELADA:
        return 'bg-danger-100 text-danger-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getEstadoTexto = (estado) => {
    switch (estado) {
      case ESTADOS_RESERVA.CONFIRMADA:
        return 'Confirmada'
      case ESTADOS_RESERVA.PENDIENTE:
        return 'Pendiente'
      case ESTADOS_RESERVA.CANCELADA:
        return 'Cancelada'
      default:
        return estado
    }
  }

  return (
    <div className="space-y-2 max-h-96 overflow-y-auto">
      {reservasOrdenadas.map((reserva) => (
        <div
          key={reserva.id}
          className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
        >
          <div className="flex justify-between items-start mb-2">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-gray-900">{reserva.hora}</span>
                <span className="text-sm text-gray-600">•</span>
                <span className="text-sm font-medium text-gray-700">
                  {reserva.personas} {reserva.personas === 1 ? 'persona' : 'personas'}
                </span>
              </div>
              
              {reserva.nombre && (
                <p className="text-sm text-gray-600 mt-1">{reserva.nombre}</p>
              )}
              
              {reserva.telefono && (
                <p className="text-xs text-gray-500 mt-1">{reserva.telefono}</p>
              )}
            </div>
            
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getEstadoColor(reserva.estado)}`}>
              {getEstadoTexto(reserva.estado)}
            </span>
          </div>

          {reserva.notas && (
            <div className="mt-2 p-2 bg-white rounded text-xs text-gray-600 border border-gray-200">
              <span className="font-medium">Notas:</span> {reserva.notas}
            </div>
          )}

          {reserva.mesasAsignadas && reserva.mesasAsignadas.length > 0 && (
            <div className="mt-2 text-xs text-gray-500">
              Mesas asignadas: {reserva.mesasAsignadas.join(', ')}
            </div>
          )}
        </div>
      ))}
      
      <div className="pt-2 border-t border-gray-200">
        <div className="text-sm text-gray-600 text-center">
          {reservas.length} {reservas.length === 1 ? 'reserva' : 'reservas'} totales
        </div>
      </div>
    </div>
  )
}

export default ListaReservas
