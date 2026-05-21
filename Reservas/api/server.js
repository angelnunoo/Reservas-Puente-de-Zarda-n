import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { Reserva, ZONAS, ESTADOS_RESERVA } from '../shared/types.js';
import { OptimizadorMesas, validarReserva, formatearFecha } from '../shared/utils.js';
import { ReservationEngine } from './services/reservationEngine.js';
import { SystemStateService } from './services/systemStateService.js';
import { PriorityService } from './services/priorityService.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Archivo de datos
const DATA_FILE = path.join(__dirname, 'data', 'reservas.json');

// Inicializar archivo de datos si no existe
async function inicializarDatos() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
  }
}

// Leer reservas
async function leerReservas() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

// Guardar reservas
async function guardarReservas(reservas) {
  await fs.writeFile(DATA_FILE, JSON.stringify(reservas, null, 2));
}

// Rutas API

// Obtener todas las reservas
app.get('/api/reservas', async (req, res) => {
  try {
    const reservas = await leerReservas();
    res.json(reservas);
  } catch (error) {
    res.status(500).json({ error: 'Error al leer reservas' });
  }
});

// Obtener reservas por fecha y zona
app.get('/api/reservas/fecha/:fecha/zona/:zona', async (req, res) => {
  try {
    const { fecha, zona } = req.params;
    const reservas = await leerReservas();
    
    const filtradas = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );
    
    res.json(filtradas);
  } catch (error) {
    res.status(500).json({ error: 'Error al filtrar reservas' });
  }
});

// Crear nueva reserva
app.post('/api/reservas', async (req, res) => {
  try {
    const errores = validarReserva(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ errores });
    }

    const reservas = await leerReservas();
    const nuevaReserva = new Reserva(req.body);
    
    reservas.push(nuevaReserva.aObjeto());
    await guardarReservas(reservas);
    
    res.status(201).json(nuevaReserva.aObjeto());
  } catch (error) {
    res.status(500).json({ error: 'Error al crear reserva' });
  }
});

// Actualizar reserva
app.put('/api/reservas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reservas = await leerReservas();
    
    const index = reservas.findIndex(r => r.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }
    
    const errores = validarReserva(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ errores });
    }
    
    reservas[index] = { ...reservas[index], ...req.body };
    await guardarReservas(reservas);
    
    res.json(reservas[index]);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar reserva' });
  }
});

// Cancelar reserva
app.delete('/api/reservas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reservas = await leerReservas();
    
    const index = reservas.findIndex(r => r.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }
    
    reservas[index].estado = ESTADOS_RESERVA.CANCELADA;
    await guardarReservas(reservas);
    
    res.json({ message: 'Reserva cancelada' });
  } catch (error) {
    res.status(500).json({ error: 'Error al cancelar reserva' });
  }
});

// Obtener distribución optimizada de mesas
app.post('/api/mesas/optimizar', async (req, res) => {
  try {
    const { fecha, zona, horaInicio, horaFin } = req.body;
    
    if (!fecha || !zona) {
      return res.status(400).json({ error: 'Fecha y zona son requeridas' });
    }
    
    const reservas = await leerReservas();
    const optimizador = new OptimizadorMesas();
    
    // Filtrar reservas del período
    let reservasFiltradas = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );
    
    // Modo turno completo: todas las reservas del mismo día y zona compiten por mesas únicas.
    // No se reutiliza una mesa aunque las horas no se solapen.
    
    const distribucion = optimizador.optimizarDistribucion(reservasFiltradas, horaInicio, horaFin);
    
    res.json(distribucion);
  } catch (error) {
    console.error('Error al optimizar mesas:', error);
    res.status(500).json({ error: 'Error al optimizar distribución de mesas' });
  }
});

// Obtener estadísticas
app.get('/api/estadisticas/fecha/:fecha', async (req, res) => {
  try {
    const { fecha } = req.params;
    const reservas = await leerReservas();
    
    const reservasDia = reservas.filter(r => r.fecha === fecha);
    const confirmadas = reservasDia.filter(r => r.estado === ESTADOS_RESERVA.CONFIRMADA);
    const canceladas = reservasDia.filter(r => r.estado === ESTADOS_RESERVA.CANCELADA);
    
    const porZona = {};
    for (const zona of Object.values(ZONAS)) {
      porZona[zona] = reservasDia.filter(r => r.zona === zona).length;
    }
    
    const totalPersonas = confirmadas.reduce((sum, r) => sum + r.personas, 0);
    
    res.json({
      total: reservasDia.length,
      confirmadas: confirmadas.length,
      canceladas: canceladas.length,
      totalPersonas,
      porZona
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// ==================== ENDPOINTS OPCIONALES - RESERVATION ENGINE ====================
// Estos endpoints complementan la funcionalidad existente sin modificarla

// Sugerir asignación óptima de mesas (opcional)
app.post('/api/engine/sugerir-asignacion', async (req, res) => {
  try {
    const { reserva, reservasExistentes } = req.body;
    
    if (!reserva) {
      return res.status(400).json({ error: 'Datos de reserva requeridos' });
    }
    
    const todasLasReservas = reservasExistentes || await leerReservas();
    const engine = new ReservationEngine();
    
    const sugerencia = engine.sugerirAsignacionOptima(reserva, todasLasReservas);
    
    res.json(sugerencia);
  } catch (error) {
    console.error('Error en sugerir-asignacion:', error);
    res.status(500).json({ error: 'Error al generar sugerencia de asignación' });
  }
});

// Detectar colisiones de reserva (opcional)
app.post('/api/engine/detectar-colisiones', async (req, res) => {
  try {
    const { reserva, reservasExistentes } = req.body;
    
    if (!reserva) {
      return res.status(400).json({ error: 'Datos de reserva requeridos' });
    }
    
    const todasLasReservas = reservasExistentes || await leerReservas();
    const engine = new ReservationEngine();
    
    const colisiones = engine.detectarColisiones(reserva, todasLasReservas);
    
    res.json(colisiones);
  } catch (error) {
    console.error('Error en detectar-colisiones:', error);
    res.status(500).json({ error: 'Error al detectar colisiones' });
  }
});

// Calcular ocupación actual (opcional)
app.get('/api/engine/ocupacion/:fecha/:zona', async (req, res) => {
  try {
    const { fecha, zona } = req.params;
    const reservas = await leerReservas();
    const engine = new ReservationEngine();
    
    const ocupacion = engine.calcularOcupacionActual(reservas, fecha, zona);
    
    res.json(ocupacion);
  } catch (error) {
    console.error('Error en ocupacion:', error);
    res.status(500).json({ error: 'Error al calcular ocupación' });
  }
});

// Analizar disponibilidad (opcional)
app.post('/api/engine/disponibilidad', async (req, res) => {
  try {
    const { fecha, zona, horaInicio, horaFin } = req.body;
    
    if (!fecha || !zona) {
      return res.status(400).json({ error: 'Fecha y zona son requeridas' });
    }
    
    const reservas = await leerReservas();
    const engine = new ReservationEngine();
    
    const disponibilidad = engine.analizarDisponibilidad(
      reservas, 
      fecha, 
      zona, 
      horaInicio || '18:00', 
      horaFin || '23:59'
    );
    
    res.json(disponibilidad);
  } catch (error) {
    console.error('Error en disponibilidad:', error);
    res.status(500).json({ error: 'Error al analizar disponibilidad' });
  }
});

// ==================== ENDPOINTS OPCIONALES - SYSTEM STATE SERVICE ====================
// Estos endpoints complementan la funcionalidad existente sin modificarla

// Obtener estado completo del sistema (opcional)
app.get('/api/system/estado/:fecha/:zona', async (req, res) => {
  try {
    const { fecha, zona } = req.params;
    const reservas = await leerReservas();
    const stateService = new SystemStateService();
    
    const estado = stateService.obtenerEstadoCompleto(reservas, fecha, zona);
    
    res.json(estado);
  } catch (error) {
    console.error('Error en estado del sistema:', error);
    res.status(500).json({ error: 'Error al obtener estado del sistema' });
  }
});

// Obtener ocupación detallada (opcional)
app.get('/api/system/ocupacion/:fecha/:zona', async (req, res) => {
  try {
    const { fecha, zona } = req.params;
    const reservas = await leerReservas();
    const stateService = new SystemStateService();
    
    const reservasFiltradas = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );
    
    const ocupacion = stateService.calcularOcupacion(reservasFiltradas);
    
    res.json(ocupacion);
  } catch (error) {
    console.error('Error en ocupación:', error);
    res.status(500).json({ error: 'Error al calcular ocupación' });
  }
});

// Obtener alertas del sistema (opcional)
app.get('/api/system/alertas/:fecha/:zona', async (req, res) => {
  try {
    const { fecha, zona } = req.params;
    const reservas = await leerReservas();
    const stateService = new SystemStateService();
    
    const reservasFiltradas = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );
    
    const alertas = stateService.generarAlertas(reservasFiltradas);
    
    res.json({ alertas, total: alertas.length });
  } catch (error) {
    console.error('Error en alertas:', error);
    res.status(500).json({ error: 'Error al generar alertas' });
  }
});

// ==================== ENDPOINTS OPCIONALES - PRIORITY SERVICE ====================
// Estos endpoints complementan la funcionalidad existente sin modificarla

// Asignar prioridad a reserva (opcional)
app.post('/api/priority/asignar', async (req, res) => {
  try {
    const { reserva, opciones } = req.body;
    
    if (!reserva) {
      return res.status(400).json({ error: 'Datos de reserva requeridos' });
    }
    
    const priorityService = new PriorityService();
    const reservaConPrioridad = priorityService.asignarPrioridad(reserva, opciones);
    
    res.json(reservaConPrioridad);
  } catch (error) {
    console.error('Error en asignar prioridad:', error);
    res.status(500).json({ error: 'Error al asignar prioridad' });
  }
});

// Gestionar conflictos (opcional)
app.post('/api/priority/conflictos', async (req, res) => {
  try {
    const { reservas } = req.body;
    
    if (!reservas || !Array.isArray(reservas)) {
      return res.status(400).json({ error: 'Lista de reservas requerida' });
    }
    
    const priorityService = new PriorityService();
    const resolucion = priorityService.gestionarConflictos(reservas);
    
    res.json(resolucion);
  } catch (error) {
    console.error('Error en gestión de conflictos:', error);
    res.status(500).json({ error: 'Error al gestionar conflictos' });
  }
});

// Generar fallback sin disponibilidad (opcional)
app.post('/api/priority/fallback', async (req, res) => {
  try {
    const { reserva, reservasExistentes } = req.body;
    
    if (!reserva) {
      return res.status(400).json({ error: 'Datos de reserva requeridos' });
    }
    
    const todasLasReservas = reservasExistentes || await leerReservas();
    const priorityService = new PriorityService();
    
    const fallback = priorityService.generarFallback(reserva, todasLasReservas);
    
    res.json(fallback);
  } catch (error) {
    console.error('Error en generar fallback:', error);
    res.status(500).json({ error: 'Error al generar fallback' });
  }
});

// Ordenar reservas por prioridad (opcional)
app.post('/api/priority/ordenar', async (req, res) => {
  try {
    const { reservas } = req.body;
    
    if (!reservas || !Array.isArray(reservas)) {
      return res.status(400).json({ error: 'Lista de reservas requerida' });
    }
    
    const priorityService = new PriorityService();
    const reservasOrdenadas = priorityService.ordenarPorPrioridad(reservas);
    
    res.json({ reservas: reservasOrdenadas });
  } catch (error) {
    console.error('Error en ordenar por prioridad:', error);
    res.status(500).json({ error: 'Error al ordenar reservas' });
  }
});

// Servir archivos estáticos del cliente en producción
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

// Iniciar servidor
async function iniciar() {
  await inicializarDatos();
  
  app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📊 API de reservas disponible`);
  });
}

iniciar().catch(console.error);
