import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { Reserva, ZONAS, ESTADOS_RESERVA } from '../shared/types.js';
import { OptimizadorMesas, validarReserva, formatearFecha } from '../shared/utils.js';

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
    
    // Si se especifica un rango horario, filtrar por solapamiento
    if (horaInicio && horaFin) {
      reservasFiltradas = reservasFiltradas.filter(r => {
        const minutosReserva = optimizador.horaAMinutos(r.hora);
        const minutosInicio = optimizador.horaAMinutos(horaInicio);
        const minutosFin = optimizador.horaAMinutos(horaFin);
        
        return minutosReserva < minutosFin && (minutosReserva + 120) > minutosInicio;
      });
    }
    
    const distribucion = optimizador.optimizarDistribucion(reservasFiltradas);
    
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
