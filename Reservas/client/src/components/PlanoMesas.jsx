import React from 'react'
import { PLANO_LOGICO } from '../shared/types'

const PlanoMesas = ({ distribucion, turno }) => {
  const { mesas, grupos, mesasLibres, turno: turnoCalculado } = distribucion

  const obtenerGrupoMesa = (mesaId) => {
    return grupos.find(grupo => grupo.mesas.includes(mesaId))
  }

  const renderMesa = (mesaId) => {
    const asignaciones = mesas[mesaId] || []
    const grupo = obtenerGrupoMesa(mesaId)
    const esLibre = asignaciones.length === 0

    let clasesMesa = 'mesa '
    let contenido = mesaId
    let tooltip = `Mesa ${mesaId}`

    if (esLibre) {
      clasesMesa += 'mesa-libre'
      tooltip += ' - Libre'
    } else {
      clasesMesa += 'mesa-ocupada'
      if (grupo && grupo.mesas.length > 1) {
        clasesMesa += ' mesa-grupo'
      }

      const primeraAsignacion = asignaciones[0]
      contenido = (
        <div className="text-center">
          <div className="font-bold">{mesaId}</div>
          <div className="text-[10px] leading-tight">{primeraAsignacion.hora} · {primeraAsignacion.personas}p</div>
        </div>
      )

      tooltip += ` - ${asignaciones.map(a => `${a.hora} ${a.personas}p`).join(', ')}`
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
        <div className="grid grid-cols-1 gap-3 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-libre"></div>
            <span className="text-gray-600">Mesa libre durante todo el turno</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-ocupada bg-red-100 border-red-500"></div>
            <span className="text-gray-600">Mesa ocupada durante el turno</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 mesa mesa-grupo bg-blue-100 border-blue-500"></div>
            <span className="text-gray-600">Mesas agrupadas para una misma reserva</span>
          </div>
        </div>
      </div>
    )
  }

  const renderResumenGrupos = () => {
    if (grupos.length === 0 && (!distribucion.reservasSinAsignar || distribucion.reservasSinAsignar.length === 0)) return null

    return (
      <div className="mt-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Detalle de Reservas</h4>
        <div className="space-y-2">
          {grupos.map((grupo) => (
            <div 
              key={grupo.reservaId}
              className="p-3 rounded-lg border border-gray-200 bg-blue-50"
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

          {distribucion.reservasSinAsignar && distribucion.reservasSinAsignar.length > 0 && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50">
              <div className="font-medium text-red-800 mb-2">Reservas sin asignar</div>
              <ul className="text-sm text-red-700 space-y-1">
                {distribucion.reservasSinAsignar.map((reserva) => (
                  <li key={reserva.reservaId}>
                    {reserva.hora} · {reserva.personas} personas{reserva.nombre ? ` · ${reserva.nombre}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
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
        <div className="bg-white p-6 rounded-lg border border-gray-200 animate-fade-in">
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
            <h3 className="text-sm font-medium text-amber-800">Turno completo</h3>
            <div className="mt-2 text-sm text-amber-700">
              <p>El plan representa un turno único sin reutilización de mesas. Todo lo asignado permanece ocupado hasta el cierre.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlanoMesas
