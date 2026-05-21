import React, { useState, useEffect } from 'react';
import { useReservas } from '../context/ReservasContext';

/**
 * FlujoReserva - Componente que guía al usuario en el proceso de reserva
 * 
 * Flujo:
 * 1. Datos de reserva
 * 2. Detección de colisiones
 * 3. Sugerencia de asignación
 * 4. Confirmación
 */
export default function FlujoReserva() {
  const { crearReserva, detectarColisiones, obtenerSugerenciaAsignacion, generarFallback, reservas } = useReservas();
  
  const [paso, setPaso] = useState(1);
  const [datosReserva, setDatosReserva] = useState({
    fecha: new Date().toISOString().split('T')[0],
    hora: '20:00',
    personas: 4,
    zona: 'terraza',
    nombre: '',
    apellidos: '',
    telefono: '',
    notas: ''
  });
  const [colisiones, setColisiones] = useState(null);
  const [sugerencia, setSugerencia] = useState(null);
  const [fallback, setFallback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reservaCreada, setReservaCreada] = useState(null);

  // Generar fechas para los próximos 30 días
  const fechasDisponibles = Array.from({ length: 30 }, (_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + i);
    return fecha.toISOString().split('T')[0];
  });

  // Horarios disponibles
  const horarios = [
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
    '21:00', '21:30', '22:00', '22:30', '23:00'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setDatosReserva(prev => ({ ...prev, [name]: value }));
  };

  const paso1_validar = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Detectar colisiones
      const colisionesData = await detectarColisiones(datosReserva, reservas);
      setColisiones(colisionesData);
      
      if (colisionesData.tieneColisiones) {
        setPaso(2); // Mostrar conflictos
      } else {
        // Sin conflictos, obtener sugerencia
        const sugerenciaData = await obtenerSugerenciaAsignacion(datosReserva, reservas);
        setSugerencia(sugerenciaData);
        
        if (sugerenciaData.exito) {
          setPaso(3); // Mostrar sugerencia
        } else {
          // Sin disponibilidad, generar fallback
          const fallbackData = await generarFallback(datosReserva, reservas);
          setFallback(fallbackData);
          setPaso(4); // Mostrar fallback
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const paso2_continuar = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Intentar obtener sugerencia a pesar de conflictos
      const sugerenciaData = await obtenerSugerenciaAsignacion(datosReserva, reservas);
      setSugerencia(sugerenciaData);
      setPaso(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const paso3_confirmar = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const reserva = await crearReserva(datosReserva);
      setReservaCreada(reserva);
      setPaso(5); // Confirmación final
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const paso4_seleccionarAlternativa = (alternativa) => {
    setDatosReserva(prev => ({ ...prev, hora: alternativa.valor }));
    setPaso(1);
  };

  const reiniciar = () => {
    setPaso(1);
    setDatosReserva({
      fecha: new Date().toISOString().split('T')[0],
      hora: '20:00',
      personas: 4,
      zona: 'terraza',
      nombre: '',
      apellidos: '',
      telefono: '',
      notas: ''
    });
    setColisiones(null);
    setSugerencia(null);
    setFallback(null);
    setError(null);
    setReservaCreada(null);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Nueva Reserva</h2>
      
      {/* Indicador de progreso */}
      <div className="flex items-center justify-between mb-8">
        <div className={`flex-1 h-2 rounded-full ${paso >= 1 ? 'bg-blue-500' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full mx-2 ${paso >= 2 ? 'bg-blue-500' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full ${paso >= 3 ? 'bg-blue-500' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full mx-2 ${paso >= 4 ? 'bg-blue-500' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full ${paso >= 5 ? 'bg-green-500' : 'bg-gray-200'}`} />
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* PASO 1: Datos de reserva */}
      {paso === 1 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
            <select
              name="fecha"
              value={datosReserva.fecha}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {fechasDisponibles.map(fecha => (
                <option key={fecha} value={fecha}>{fecha}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
            <select
              name="hora"
              value={datosReserva.hora}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {horarios.map(hora => (
                <option key={hora} value={hora}>{hora}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Número de personas</label>
            <select
              name="personas"
              value={datosReserva.personas}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {[1,2,3,4,5,6,7,8,9,10].map(n => (
                <option key={n} value={n}>{n} persona{n !== 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
            <input
              type="text"
              name="nombre"
              value={datosReserva.nombre}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Tu nombre"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Apellidos</label>
            <input
              type="text"
              name="apellidos"
              value={datosReserva.apellidos}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Tus apellidos"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
            <input
              type="tel"
              name="telefono"
              value={datosReserva.telefono}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Tu teléfono"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas (opcional)</label>
            <textarea
              name="notas"
              value={datosReserva.notas}
              onChange={handleInputChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={2}
              placeholder="Cualquier nota especial"
            />
          </div>

          <button
            onClick={paso1_validar}
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium"
          >
            {loading ? 'Verificando disponibilidad...' : 'Continuar'}
          </button>
        </div>
      )}

      {/* PASO 2: Conflictos detectados */}
      {paso === 2 && colisiones && (
        <div className="space-y-4">
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Conflictos detectados</h3>
            <p className="text-yellow-700 mb-3">{colisiones.recomendacion?.mensaje}</p>
            
            {colisiones.colisiones.length > 0 && (
              <div className="space-y-2">
                {colisiones.colisiones.map((colision, idx) => (
                  <div key={idx} className="text-sm text-yellow-700">
                    • {colision.detalles?.tipo} - Severidad: {colision.severidad}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={paso2_continuar}
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium"
          >
            {loading ? 'Analizando...' : 'Ver sugerencias del sistema'}
          </button>

          <button
            onClick={() => setPaso(1)}
            className="w-full py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
          >
            Modificar datos
          </button>
        </div>
      )}

      {/* PASO 3: Sugerencia de asignación */}
      {paso === 3 && sugerencia && (
        <div className="space-y-4">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-semibold text-green-800 mb-2">✅ Sugerencia del sistema</h3>
            <p className="text-green-700 mb-2">{sugerencia.razon}</p>
            
            {sugerencia.mesasSugeridas.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium text-green-800">Mesas sugeridas:</p>
                <div className="flex gap-2 mt-2">
                  {sugerencia.mesasSugeridas.map((mesa, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-200 text-green-800 rounded-full text-sm font-medium">
                      {mesa}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {sugerencia.alternativas && sugerencia.alternativas.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">📅 Alternativas disponibles</h3>
              <div className="space-y-2">
                {sugerencia.alternativas.map((alt, idx) => (
                  <div key={idx} className="text-sm text-blue-700">
                    • {alt.valor} - {alt.motivo}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">Resumen de reserva</h3>
            <div className="space-y-1 text-sm text-gray-700">
              <p>📅 {datosReserva.fecha} a las {datosReserva.hora}</p>
              <p>👥 {datosReserva.personas} persona{datosReserva.personas !== 1 ? 's' : ''}</p>
              <p>📍 {datosReserva.zona}</p>
              {datosReserva.nombre && <p>👤 {datosReserva.nombre}</p>}
            </div>
          </div>

          <button
            onClick={paso3_confirmar}
            disabled={loading}
            className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-medium"
          >
            {loading ? 'Confirmando reserva...' : 'Confirmar reserva'}
          </button>

          <button
            onClick={() => setPaso(1)}
            className="w-full py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
          >
            Modificar datos
          </button>
        </div>
      )}

      {/* PASO 4: Fallback sin disponibilidad */}
      {paso === 4 && fallback && (
        <div className="space-y-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <h3 className="font-semibold text-red-800 mb-2">❌ Sin disponibilidad</h3>
            <p className="text-red-700 mb-3">{fallback.recomendacion?.mensaje}</p>
            
            {fallback.compensacion && (
              <div className="mt-3 p-3 bg-red-100 rounded-lg">
                <p className="text-sm text-red-800 font-medium">{fallback.compensacion.mensaje}</p>
                <p className="text-sm text-red-700 mt-1">{fallback.compensacion.oferta}</p>
              </div>
            )}
          </div>

          {fallback.alternativasHorario && fallback.alternativasHorario.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">📅 Horarios alternativos</h3>
              <div className="space-y-2">
                {fallback.alternativasHorario.map((alt, idx) => (
                  <button
                    key={idx}
                    onClick={() => paso4_seleccionarAlternativa(alt)}
                    className="w-full text-left p-2 bg-white border border-blue-200 rounded-lg hover:bg-blue-100 transition"
                  >
                    <div className="font-medium text-blue-800">{alt.valor}</div>
                    <div className="text-sm text-blue-600">{alt.motivo} ({alt.diferencia})</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setPaso(1)}
            className="w-full py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
          >
            Seleccionar otra fecha
          </button>
        </div>
      )}

      {/* PASO 5: Confirmación final */}
      {paso === 5 && reservaCreada && (
        <div className="space-y-4 text-center">
          <div className="p-6 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-2xl font-bold text-green-800 mb-2">¡Reserva confirmada!</h3>
            <p className="text-green-700 mb-4">Tu código de reserva es:</p>
            <div className="text-3xl font-mono font-bold text-green-900 bg-white p-4 rounded-lg border-2 border-green-300">
              {reservaCreada.id}
            </div>
          </div>

          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-left">
            <h3 className="font-semibold text-gray-800 mb-2">Detalles de la reserva</h3>
            <div className="space-y-1 text-sm text-gray-700">
              <p>📅 {reservaCreada.fecha} a las {reservaCreada.hora}</p>
              <p>👥 {reservaCreada.personas} persona{reservaCreada.personas !== 1 ? 's' : ''}</p>
              <p>📍 {reservaCreada.zona}</p>
              {reservaCreada.nombre && <p>👤 {reservaCreada.nombre}</p>}
            </div>
          </div>

          <button
            onClick={reiniciar}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Nueva reserva
          </button>
        </div>
      )}
    </div>
  );
}
