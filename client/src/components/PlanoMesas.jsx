import React from 'react'
import { PLANO_LOGICO } from '../shared/types'

const PlanoMesas = ({ distribucion, turno }) => {
  const { mesas, grupos, mesasLibres, turno: turnoCalculado } = distribucion

  // Colores para diferentes reservas
  const coloresReservas = [
    'bg-blue-100 border-blue-500 text-blue-900',
    'bg-green-100 border-green-500 text-green-900',
    'bg-purple-100 border-purple-500 text-purple-900',
    'bg-yellow-100 border-yellow-500 text-yellow-900',
    'bg-pink-100 border-pink-500 text-pink-900',
    'bg-indigo-100 border-indigo-500 text-indigo-900'
  ]

  const obtenerColorReserva = (reservaId) => {
    const index = grupos.findIndex(g => g.reservaId === reservaId)
    return coloresReservas[index % coloresReservas.length]
  }

  const obtenerGrupoMesa = (mesaId) => {
    return grupos.find(grupo => grupo.mesas.includes(mesaId))
  }

  const renderMesa = (mesaId) => {
    const mesaOcupada = mesas[mesaId]
    const grupo = obtenerGrupoMesa(mesaId)
    const esLibre = mesasLibres.includes(mesaId)

    let clasesMesa = 'mesa '
    let contenido = mesaId
    let tooltip = ''

    if (esLibre) {
      clasesMesa += 'mesa-libre'
      tooltip = `Mesa ${mesaId} - Libre`
    } else if (mesaOcupada && grupo) {
      clasesMesa += 'mesa-ocupada ' + obtenerColorReserva(grupo.reservaId)
      if (grupo.mesas.length > 1) {
        clasesMesa += ' mesa-grupo'
      }
      contenido = (
        <div className="text-center">
          <div className="font-bold">{mesaId}</div>
          <div className="text-xs">{grupo.reserva.personas}p</div>
          <div className="text-xs">{grupo.reserva.hora}</div>
        </div>
      )
      tooltip = `Mesa ${mesaId} - ${grupo.reserva.hora} - ${grupo.reserva.personas} personas - ${grupo.reserva.nombre || 'Sin nombre'}`
    }

    return (
      <div
        key={mesaId}
        className={clasesMesa}
        title={tooltip}
        style={{
          gridColumn: PLANO_LOGICO.posiciones[mesaId].columna + 1,
          gridRow: PLANO_LOGICO.posiciones[mesaId].fila + 1
        }}
      >
        {contenido}
      </div>
    )
  }

  const renderLeyenda = () => {
    return (
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Leyenda</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-libre"></div>
            <span className="text-gray-600">Mesa libre</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-ocupada bg-blue-100 border-blue-500"></div>
            <span className="text-gray-600">Mesa ocupada</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-ocupada bg-blue-100 border-blue-500 ring-2 ring-blue-400 ring-offset-2"></div>
            <span className="text-gray-600">Mesas unidas</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="text-center">
              <div className="text-xs text-gray-500">T1</div>
              <div className="text-xs text-gray-500">4p</div>
              <div className="text-xs text-gray-500">20:30</div>
            </div>
            <span className="text-gray-600">Info en mesa</span>
          </div>
        </div>
      </div>
    )
  }

  const renderResumenGrupos = () => {
    if (grupos.length === 0) return null

    return (
      <div className="mt-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Detalle de Reservas</h4>
        <div className="space-y-2">
          {grupos.map((grupo, index) => (
            <div 
              key={grupo.reservaId}
              className={`p-3 rounded-lg border ${obtenerColorReserva(grupo.reservaId)}`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-medium">
                    {grupo.reserva.hora} - {grupo.reserva.personas} personas
                  </span>
                  {grupo.reserva.nombre && (
                    <span className="ml-2 text-sm opacity-75">({grupo.reserva.nombre})</span>
                  )}
                </div>
                <div className="text-sm">
                  Mesas: {grupo.mesas.join(', ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Título con información del turno */}
      <div className="text-center pb-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          Propuesta de distribución
        </h3>
        <p className="text-sm text-gray-600 mt-1">
          {turnoCalculado || `${turno.horaInicio} - ${turno.horaFin}`}
        </p>
        <div className="flex justify-center space-x-6 mt-3 text-sm">
          <div className="text-center">
            <div className="font-bold text-primary-600">{grupos.length}</div>
            <div className="text-gray-600">Reservas</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-success-600">
              {grupos.reduce((sum, g) => sum + g.reserva.personas, 0)}
            </div>
            <div className="text-gray-600">Personas</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-warning-600">{mesasLibres.length}</div>
            <div className="text-gray-600">Mesas libres</div>
          </div>
        </div>
      </div>

      {/* Plano visual */}
      <div className="flex justify-center">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div 
            className="grid gap-3"
            style={{
              gridTemplateColumns: 'repeat(4, 64px)',
              gridTemplateRows: 'repeat(3, 64px)',
              width: 'fit-content'
            }}
          >
            {/* Renderizar todas las mesas según su posición */}
            {Object.keys(PLANO_LOGICO.posiciones).map(mesaId => renderMesa(mesaId))}
          </div>
        </div>
      </div>

      {/* Información adicional */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderLeyenda()}
        {renderResumenGrupos()}
      </div>

      {/* Nota importante */}
      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-amber-800">Esta es una sugerencia</h3>
            <div className="mt-2 text-sm text-amber-700">
              <p>El sistema propone esta distribución como referencia. El personal puede modificarla según las necesidades reales del momento.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlanoMesas
