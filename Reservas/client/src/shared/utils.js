// Utilidades para el sistema de reservas

import { PLANO_LOGICO, REGLAS_CAPACIDAD } from './types.js';

export class OptimizadorMesas {
  constructor() {
    this.plano = PLANO_LOGICO;
  }

  // Convertir hora string a minutos para comparaciones
  horaAMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  }

  // Verificar si dos reservas se solapan en tiempo
  seSolapan(reserva1, reserva2) {
    if (reserva1.fecha !== reserva2.fecha) return false;
    if (reserva1.zona && reserva2.zona && reserva1.zona !== reserva2.zona) return false;
    return true;
  }

  // Obtener mesas contiguas para un grupo
  obtenerMesasContiguas(cantidad, mesasOcupadas) {
    const mesasDisponibles = Object.keys(this.plano.posiciones)
      .filter(mesa => !mesasOcupadas.includes(mesa));
    
    if (cantidad === 1) {
      return mesasDisponibles.length > 0 ? [mesasDisponibles[0]] : [];
    }

    // Para grupos, buscar mesas adyacentes
    const grupos = this.encontrarGruposContiguos(mesasDisponibles);
    const grupoAdecuado = grupos.find(grupo => grupo.length >= cantidad);
    
    return grupoAdecuado ? grupoAdecuado.slice(0, cantidad) : [];
  }

  buscarMejorOpcion(cantidad, mesasDisponibles) {
    if (mesasDisponibles.length < cantidad) {
      return [];
    }

    const grupos = this.encontrarGruposContiguos(mesasDisponibles);
    const grupoAdecuado = grupos.find(grupo => grupo.length >= cantidad);
    if (grupoAdecuado) {
      return grupoAdecuado.slice(0, cantidad);
    }

    return mesasDisponibles.slice(0, cantidad);
  }

  // Encontrar grupos de mesas contiguas
  encontrarGruposContiguos(mesas) {
    const grupos = [];
    const visitadas = new Set();
    
    for (const mesa of mesas) {
      if (visitadas.has(mesa)) continue;
      
      const grupo = this.bfsContiguas(mesa, mesas, visitadas);
      if (grupo.length > 0) {
        grupos.push(grupo);
      }
    }
    
    return grupos.sort((a, b) => b.length - a.length);
  }

  // BFS para encontrar mesas contiguas
  bfsContiguas(mesaInicial, mesasDisponibles, visitadas) {
    const grupo = [];
    const cola = [mesaInicial];
    
    while (cola.length > 0) {
      const mesaActual = cola.shift();
      
      if (visitadas.has(mesaActual) || !mesasDisponibles.includes(mesaActual)) {
        continue;
      }
      
      visitadas.add(mesaActual);
      grupo.push(mesaActual);
      
      // Añadir mesas adyacentes
      const adyacentes = this.getMesasAdyacentes(mesaActual);
      for (const adyacente of adyacentes) {
        if (!visitadas.has(adyacente) && mesasDisponibles.includes(adyacente)) {
          cola.push(adyacente);
        }
      }
    }
    
    return grupo;
  }

  // Obtener mesas adyacentes
  getMesasAdyacentes(mesaId) {
    const pos = this.plano.posiciones[mesaId];
    if (!pos) return [];
    
    const adyacentes = [];
    const direcciones = [
      { fila: -1, columna: 0 },  // arriba
      { fila: 1, columna: 0 },   // abajo
      { fila: 0, columna: -1 },  // izquierda
      { fila: 0, columna: 1 }    // derecha
    ];
    
    for (const dir of direcciones) {
      const nuevaFila = pos.fila + dir.fila;
      const nuevaColumna = pos.columna + dir.columna;
      
      // Buscar mesa en esta posición
      for (const [id, posicion] of Object.entries(this.plano.posiciones)) {
        if (posicion.fila === nuevaFila && posicion.columna === nuevaColumna) {
          adyacentes.push(id);
          break;
        }
      }
    }
    
    return adyacentes;
  }

  // Optimizar distribución para un conjunto de reservas
  optimizarDistribucion(reservas, horaInicioTurno, horaFinTurno) {
    const distribucion = {
      mesas: {},
      grupos: [],
      mesasLibres: Object.keys(this.plano.posiciones),
      turno: horaInicioTurno && horaFinTurno ? `${horaInicioTurno} - ${horaFinTurno}` : 'Turno completo',
      reservasSinAsignar: []
    };

    if (reservas.length === 0) {
      return distribucion;
    }

    const reservasOrdenadas = [...reservas].sort((a, b) => {
      const mesasA = this.calcularMesasNecesarias(a.personas);
      const mesasB = this.calcularMesasNecesarias(b.personas);
      if (mesasA !== mesasB) return mesasB - mesasA;
      if (a.personas !== b.personas) return b.personas - a.personas;
      return a.hora.localeCompare(b.hora);
    });

    const mesasOcupadas = new Set();

    for (const reserva of reservasOrdenadas) {
      const mesasNecesarias = this.calcularMesasNecesarias(reserva.personas);
      const mesasDisponibles = Object.keys(this.plano.posiciones).filter(mesa => !mesasOcupadas.has(mesa));
      let mesasAsignadas = this.encontrarMejorGrupo(mesasNecesarias, mesasDisponibles);

      if (mesasAsignadas.length < mesasNecesarias) {
        mesasAsignadas = this.buscarMejorOpcion(mesasNecesarias, mesasDisponibles);
      }

      if (mesasAsignadas.length === mesasNecesarias) {
        for (const mesa of mesasAsignadas) {
          mesasOcupadas.add(mesa);
          if (!distribucion.mesas[mesa]) {
            distribucion.mesas[mesa] = [];
          }
          distribucion.mesas[mesa].push({
            reservaId: reserva.id,
            hora: reserva.hora,
            personas: reserva.personas,
            nombre: reserva.nombre
          });
        }

        distribucion.grupos.push({
          reservaId: reserva.id,
          mesas: mesasAsignadas,
          reserva: {
            hora: reserva.hora,
            personas: reserva.personas,
            nombre: reserva.nombre
          }
        });
      } else {
        distribucion.reservasSinAsignar.push({
          reservaId: reserva.id,
          hora: reserva.hora,
          personas: reserva.personas,
          nombre: reserva.nombre
        });
      }
    }

    distribucion.mesasLibres = Object.keys(this.plano.posiciones).filter(
      mesa => !mesasOcupadas.has(mesa)
    );

    return distribucion;
  }

  // Calcular mesas necesarias según personas
  calcularMesasNecesarias(personas) {
    const regla = REGLAS_CAPACIDAD.find(r => 
      personas >= r.min && personas <= r.max
    );
    return regla ? regla.mesas : 1;
  }

  // Convertir minutos a hora string
  minutosAHora(minutos) {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  // Obtener reservas que se solapan con una reserva dada
  obtenerReservasSolapadas(reserva, todasLasReservas) {
    return todasLasReservas.filter(r => 
      r.id !== reserva.id && this.seSolapan(reserva, r)
    );
  }
}

// Utilidades de fecha
export function formatearFecha(fecha) {
  const date = new Date(fecha);
  return date.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export function obtenerFechaActual() {
  return new Date().toISOString().split('T')[0];
}

// Utilidades de validación
export function validarReserva(data) {
  const errores = [];

  if (!data.fecha) errores.push('La fecha es obligatoria');
  if (!data.hora) errores.push('La hora es obligatoria');
  if (!data.personas || data.personas < 1 || data.personas > 10) {
    errores.push('El número de personas debe estar entre 1 y 10');
  }
  if (!data.zona) errores.push('La zona es obligatoria');

  // Validar formato de hora
  if (data.hora && !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(data.hora)) {
    errores.push('Formato de hora inválido (use HH:MM)');
  }

  return errores;
}
