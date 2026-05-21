import React from 'react'
import { ZONAS } from '../shared/types'

const SelectorZona = ({ zonaSeleccionada, onZonaChange }) => {
  const zonas = [
    { id: ZONAS.TERRAZA, nombre: 'Terraza', icono: '☀️' }
  ]

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Zona
      </label>
      <div className="grid grid-cols-1 gap-2">
        {zonas.map(zona => (
          <button
            key={zona.id}
            onClick={() => onZonaChange(zona.id)}
            className={`p-2 rounded-lg border text-left transition-all ${
              zonaSeleccionada === zona.id
                ? 'bg-primary-50 border-primary-500 text-primary-900'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center space-x-2">
              <span className="text-lg">{zona.icono}</span>
              <span className="font-medium">{zona.nombre}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default SelectorZona
