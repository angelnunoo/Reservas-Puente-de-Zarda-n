import React, { createContext, useContext, useReducer, useEffect } from 'react'
import axios from 'axios'

const ReservasContext = createContext()

// Acciones
const ACCIONES = {
  SET_RESERVAS: 'SET_RESERVAS',
  ADD_RESERVA: 'ADD_RESERVA',
  UPDATE_RESERVA: 'UPDATE_RESERVA',
  DELETE_RESERVA: 'DELETE_RESERVA',
  SET_DISTRIBUCION: 'SET_DISTRIBUCION',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR'
}

// Reducer
const reducer = (state, action) => {
  switch (action.type) {
    case ACCIONES.SET_RESERVAS:
      return { ...state, reservas: action.payload, loading: false }
    
    case ACCIONES.ADD_RESERVA:
      return { 
        ...state, 
        reservas: [...state.reservas, action.payload],
        loading: false 
      }
    
    case ACCIONES.UPDATE_RESERVA:
      return {
        ...state,
        reservas: state.reservas.map(r => 
          r.id === action.payload.id ? action.payload : r
        ),
        loading: false
      }
    
    case ACCIONES.DELETE_RESERVA:
      return {
        ...state,
        reservas: state.reservas.filter(r => r.id !== action.payload),
        loading: false
      }
    
    case ACCIONES.SET_DISTRIBUCION:
      return { ...state, distribucion: action.payload, loading: false }
    
    case ACCIONES.SET_LOADING:
      return { ...state, loading: action.payload }
    
    case ACCIONES.SET_ERROR:
      return { ...state, error: action.payload, loading: false }
    
    default:
      return state
  }
}

// Estado inicial
const initialState = {
  reservas: [],
  distribucion: null,
  loading: false,
  error: null
}

// Provider
export const ReservasProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState)

  // Cargar reservas
  const cargarReservas = async () => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      const response = await axios.get('/api/reservas')
      dispatch({ type: ACCIONES.SET_RESERVAS, payload: response.data })
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.message })
    }
  }

  // Crear reserva
  const crearReserva = async (reserva) => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      const response = await axios.post('/api/reservas', reserva)
      dispatch({ type: ACCIONES.ADD_RESERVA, payload: response.data })
      return response.data
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.response?.data?.errores || error.message })
      throw error
    }
  }

  // Actualizar reserva
  const actualizarReserva = async (id, reserva) => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      const response = await axios.put(`/api/reservas/${id}`, reserva)
      dispatch({ type: ACCIONES.UPDATE_RESERVA, payload: response.data })
      return response.data
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.response?.data?.errores || error.message })
      throw error
    }
  }

  // Cancelar reserva
  const cancelarReserva = async (id) => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      await axios.delete(`/api/reservas/${id}`)
      dispatch({ type: ACCIONES.DELETE_RESERVA, payload: id })
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.message })
      throw error
    }
  }

  // Obtener reservas por fecha y zona
  const obtenerReservasPorFecha = async (fecha, zona) => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      const response = await axios.get(`/api/reservas/fecha/${fecha}/zona/${zona}`)
      return response.data
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.message })
      throw error
    }
  }

  // Optimizar distribución de mesas
  const optimizarMesas = async (fecha, zona, horaInicio, horaFin) => {
    dispatch({ type: ACCIONES.SET_LOADING, payload: true })
    try {
      const response = await axios.post('/api/mesas/optimizar', {
        fecha,
        zona,
        horaInicio,
        horaFin
      })
      dispatch({ type: ACCIONES.SET_DISTRIBUCION, payload: response.data })
      return response.data
    } catch (error) {
      dispatch({ type: ACCIONES.SET_ERROR, payload: error.message })
      throw error
    }
  }

  // Limpiar error
  const limpiarError = () => {
    dispatch({ type: ACCIONES.SET_ERROR, payload: null })
  }

  const value = {
    ...state,
    cargarReservas,
    crearReserva,
    actualizarReserva,
    cancelarReserva,
    obtenerReservasPorFecha,
    optimizarMesas,
    limpiarError
  }

  return (
    <ReservasContext.Provider value={value}>
      {children}
    </ReservasContext.Provider>
  )
}

// Hook para usar el contexto
export const useReservas = () => {
  const context = useContext(ReservasContext)
  if (!context) {
    throw new Error('useReservas debe ser usado dentro de ReservasProvider')
  }
  return context
}
