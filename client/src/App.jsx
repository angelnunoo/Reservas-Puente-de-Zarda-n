import React from 'react'
import { Routes, Route } from 'react-router-dom'
import PanelBar from './components/PanelBar'
import ClienteReserva from './components/ClienteReserva'
import { ReservasProvider } from './context/ReservasContext'

function App() {
  return (
    <ReservasProvider>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<PanelBar />} />
          <Route path="/reserva" element={<ClienteReserva />} />
        </Routes>
      </div>
    </ReservasProvider>
  )
}

export default App
