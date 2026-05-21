/**
 * ReservationEngine - Capa de Inteligencia para Reservas
 * 
 * Módulo opcional que complementa la lógica existente sin reemplazarla.
 * Proporciona análisis avanzado y sugerencias inteligentes.
 * 
 * Principios:
 * - NO modifica lógica core existente
 * - Devuelve resultados opcionales con fallback seguro
 * - Es desacoplado y reversible
 */

import { PLANO_LOGICO, REGLAS_CAPACIDAD, ESTADOS_RESERVA } from '../../shared/types.js';

export class ReservationEngine {
  constructor() {
    this.plano = PLANO_LOGICO;
    this.reglas = REGLAS_CAPACIDAD;
  }

  /**
   * Sugerir asignación de mesa óptima para una reserva
   * @param {Object} nuevaReserva - Datos de la nueva reserva
   * @param {Array} reservasExistentes - Reservas existentes
   * @returns {Object} Sugerencia con mesas recomendadas y alternativas
   */
  sugerirAsignacionOptima(nuevaReserva, reservasExistentes) {
    try {
      const mesasNecesarias = this.calcularMesasNecesarias(nuevaReserva.personas);
      const mesasDisponibles = this.obtenerMesasDisponibles(nuevaReserva, reservasExistentes);
      
      if (mesasDisponibles.length < mesasNecesarias) {
        return {
          exito: false,
          mensaje: 'No hay suficientes mesas disponibles',
          mesasSugeridas: [],
          alternativas: this.generarAlternativas(nuevaReserva, reservasExistentes)
        };
      }

      const mesasSugeridas = this.encontrarMejorGrupo(mesasNecesarias, mesasDisponibles);
      
      return {
        exito: true,
        mesasSugeridas,
        razon: this.explicarSugerencia(mesasSugeridas, nuevaReserva),
        alternativas: this.generarAlternativas(nuevaReserva, reservasExistentes)
      };
    } catch (error) {
      console.error('Error en sugerirAsignacionOptima:', error);
      return {
        exito: false,
        mensaje: 'Error al generar sugerencia',
        mesasSugeridas: [],
        alternativas: []
      };
    }
  }

  /**
   * Detectar colisiones potenciales entre reservas
   * @param {Object} reserva - Reserva a verificar
   * @param {Array} reservasExistentes - Reservas existentes
   * @returns {Object} Análisis de colisiones
   */
  detectarColisiones(reserva, reservasExistentes) {
    const colisiones = [];
    const advertencias = [];

    for (const existente of reservasExistentes) {
      if (existente.id === reserva.id) continue;
      if (existente.estado === ESTADOS_RESERVA.CANCELADA) continue;
      if (existente.fecha !== reserva.fecha) continue;

      const solapamiento = this.analizarSolapamiento(reserva, existente);
      
      if (solapamiento.colisiona) {
        colisiones.push({
          reservaId: existente.id,
          tipo: 'colision',
          severidad: 'alta',
          detalles: solapamiento
        });
      } else if (solapamiento.cercano) {
        advertencias.push({
          reservaId: existente.id,
          tipo: 'cercano',
          severidad: 'media',
          detalles: solapamiento
        });
      }
    }

    return {
      tieneColisiones: colisiones.length > 0,
      colisiones,
      advertencias,
      recomendacion: this.generarRecomendacionColision(colisiones, advertencias)
    };
  }

  /**
   * Calcular ocupación actual en tiempo real
   * @param {Array} reservas - Todas las reservas
   * @param {string} fecha - Fecha a analizar
   * @param {string} zona - Zona a analizar
   * @returns {Object} Métricas de ocupación
   */
  calcularOcupacionActual(reservas, fecha, zona) {
    const reservasDia = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );

    const totalMesas = Object.keys(this.plano.posiciones).length;
    const mesasOcupadas = new Set();
    
    for (const reserva of reservasDia) {
      const mesasNecesarias = this.calcularMesasNecesarias(reserva.personas);
      mesasOcupadas.add(mesasNecesarias);
    }

    const porcentajeOcupacion = (mesasOcupadas.size / totalMesas) * 100;
    
    return {
      fecha,
      zona,
      totalMesas,
      mesasOcupadas: mesasOcupadas.size,
      mesasLibres: totalMesas - mesasOcupadas.size,
      porcentajeOcupacion: Math.round(porcentajeOcupacion * 10) / 10,
      nivelOcupacion: this.clasificarOcupacion(porcentajeOcupacion),
      totalReservas: reservasDia.length,
      totalPersonas: reservasDia.reduce((sum, r) => sum + r.personas, 0)
    };
  }

  /**
   * Analizar disponibilidad para un rango horario específico
   * @param {Array} reservas - Todas las reservas
   * @param {string} fecha - Fecha
   * @param {string} zona - Zona
   * @param {string} horaInicio - Hora inicio
   * @param {string} horaFin - Hora fin
   * @returns {Object} Análisis de disponibilidad
   */
  analizarDisponibilidad(reservas, fecha, zona, horaInicio, horaFin) {
    const reservasEnPeriodo = this.filtrarPorPeriodo(reservas, fecha, zona, horaInicio, horaFin);
    const ocupacion = this.calcularOcupacionActual(reservasEnPeriodo, fecha, zona);
    
    const horasPico = this.identificarHorasPico(reservas, fecha, zona);
    const horasDisponibles = this.calcularHorasDisponibles(reservas, fecha, zona, horaInicio, horaFin);

    return {
      ocupacion,
      horasPico,
      horasDisponibles,
      recomendacion: this.generarRecomendacionDisponibilidad(ocupacion, horasDisponibles)
    };
  }

  // ==================== MÉTODOS PRIVADOS ====================

  calcularMesasNecesarias(personas) {
    const regla = this.reglas.find(r => 
      personas >= r.min && personas <= r.max
    );
    return regla ? regla.mesas : 1;
  }

  obtenerMesasDisponibles(nuevaReserva, reservasExistentes) {
    const mesasOcupadas = new Set();
    
    for (const reserva of reservasExistentes) {
      if (reserva.estado === ESTADOS_RESERVA.CANCELADA) continue;
      if (reserva.fecha !== nuevaReserva.fecha) continue;
      if (reserva.zona && nuevaReserva.zona && reserva.zona !== nuevaReserva.zona) continue;

      const mesas = reserva.mesasAsignadas || [];
      mesas.forEach(m => mesasOcupadas.add(m));
    }

    return Object.keys(this.plano.posiciones).filter(m => !mesasOcupadas.has(m));
  }

  encontrarMejorGrupo(cantidad, mesasDisponibles) {
    if (cantidad === 1) {
      return mesasDisponibles.length > 0 ? [mesasDisponibles[0]] : [];
    }

    const grupos = this.encontrarGruposContiguos(mesasDisponibles);
    const grupoAdecuado = grupos.find(grupo => grupo.length >= cantidad);
    
    return grupoAdecuado ? grupoAdecuado.slice(0, cantidad) : mesasDisponibles.slice(0, cantidad);
  }

  encontrarGruposContiguas(mesas) {
    const grupos = [];
    const visitadas = new Set();
    
    for (const mesa of mesas) {
      if (visitadas.has(mesa)) continue;
      const grupo = this.bfsContiguas(mesa, mesas, visitadas);
      if (grupo.length > 0) grupos.push(grupo);
    }
    
    return grupos.sort((a, b) => b.length - a.length);
  }

  bfsContiguas(mesaInicial, mesasDisponibles, visitadas) {
    const grupo = [];
    const cola = [mesaInicial];
    
    while (cola.length > 0) {
      const mesaActual = cola.shift();
      if (visitadas.has(mesaActual) || !mesasDisponibles.includes(mesaActual)) continue;
      
      visitadas.add(mesaActual);
      grupo.push(mesaActual);
      
      const adyacentes = this.getMesasAdyacentes(mesaActual);
      for (const adyacente of adyacentes) {
        if (!visitadas.has(adyacente) && mesasDisponibles.includes(adyacente)) {
          cola.push(adyacente);
        }
      }
    }
    
    return grupo;
  }

  getMesasAdyacentes(mesaId) {
    const pos = this.plano.posiciones[mesaId];
    if (!pos) return [];
    
    const adyacentes = [];
    const direcciones = [
      { fila: -1, columna: 0 },
      { fila: 1, columna: 0 },
      { fila: 0, columna: -1 },
      { fila: 0, columna: 1 }
    ];
    
    for (const dir of direcciones) {
      const nuevaFila = pos.fila + dir.fila;
      const nuevaColumna = pos.columna + dir.columna;
      
      for (const [id, posicion] of Object.entries(this.plano.posiciones)) {
        if (posicion.fila === nuevaFila && posicion.columna === nuevaColumna) {
          adyacentes.push(id);
          break;
        }
      }
    }
    
    return adyacentes;
  }

  seSolapan(reserva1, reserva2) {
    if (reserva1.fecha !== reserva2.fecha) return false;
    if (reserva1.zona && reserva2.zona && reserva1.zona !== reserva2.zona) return false;
    return true;
  }

  horaAMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  }

  analizarSolapamiento(reserva1, reserva2) {
    if (reserva1.fecha !== reserva2.fecha || (reserva1.zona && reserva2.zona && reserva1.zona !== reserva2.zona)) {
      return { colisiona: false, cercano: false };
    }

    const inicio1 = this.horaAMinutos(reserva1.hora);
    const fin1 = inicio1 + 120;
    const inicio2 = this.horaAMinutos(reserva2.hora);
    const fin2 = inicio2 + 120;

    return {
      colisiona: true,
      cercano: false,
      inicio1,
      fin1,
      inicio2,
      fin2,
      motivo: 'Turno completo: mesas no reutilizables'
    };
  }

  explicarSugerencia(mesas, reserva) {
    return `Asignación óptima para ${reserva.personas} personas: ${mesas.join(', ')}`;
  }

  generarAlternativas(reserva, reservasExistentes) {
    const alternativas = [];
    
    // Sugerir horarios cercanos
    const horaActual = this.horaAMinutos(reserva.hora);
    for (const offset of [-30, 30, 60, -60]) {
      const nuevaHora = horaActual + offset;
      if (nuevaHora >= 18 * 60 && nuevaHora <= 23 * 60) {
        const horaStr = this.minutosAHora(nuevaHora);
        const reservaAlternativa = { ...reserva, hora: horaStr };
        const colisiones = this.detectarColisiones(reservaAlternativa, reservasExistentes);
        
        if (!colisiones.tieneColisiones) {
          alternativas.push({
            tipo: 'horario',
            valor: horaStr,
            motivo: 'Sin colisiones'
          });
        }
      }
    }
    
    return alternativas.slice(0, 3);
  }

  generarRecomendacionColision(colisiones, advertencias) {
    if (colisiones.length > 0) {
      return {
        accion: 'reprogramar',
        mensaje: 'Se recomienda reprogramar la reserva',
        prioridad: 'alta'
      };
    }
    
    if (advertencias.length > 0) {
      return {
        accion: 'revisar',
        mensaje: 'Se recomienda revisar la reserva',
        prioridad: 'media'
      };
    }
    
    return {
      accion: 'confirmar',
      mensaje: 'Sin conflictos detectados',
      prioridad: 'baja'
    };
  }

  clasificarOcupacion(porcentaje) {
    if (porcentaje >= 90) return 'crítico';
    if (porcentaje >= 70) return 'alto';
    if (porcentaje >= 50) return 'medio';
    if (porcentaje >= 30) return 'bajo';
    return 'muy_bajo';
  }

  identificarHorasPico(reservas, fecha, zona) {
    const reservasDia = reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );

    const porHora = {};
    for (const reserva of reservasDia) {
      const hora = reserva.hora.split(':')[0];
      porHora[hora] = (porHora[hora] || 0) + reserva.personas;
    }

    return Object.entries(porHora)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hora, personas]) => ({ hora: `${hora}:00`, personas }));
  }

  filtrarPorPeriodo(reservas, fecha, zona, horaInicio, horaFin) {
    const inicio = this.horaAMinutos(horaInicio);
    const fin = this.horaAMinutos(horaFin);
    
    return reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA &&
      this.horaAMinutos(r.hora) < fin &&
      (this.horaAMinutos(r.hora) + 120) > inicio
    );
  }

  calcularHorasDisponibles(reservas, fecha, zona, horaInicio, horaFin) {
    const inicio = this.horaAMinutos(horaInicio);
    const fin = this.horaAMinutos(horaFin);
    const disponibles = [];
    
    for (let hora = inicio; hora < fin; hora += 30) {
      const horaStr = this.minutosAHora(hora);
      const reservaTest = { fecha, zona, hora: horaStr };
      const colisiones = this.detectarColisiones(reservaTest, reservas);
      
      if (!colisiones.tieneColisiones) {
        disponibles.push(horaStr);
      }
    }
    
    return disponibles;
  }

  generarRecomendacionDisponibilidad(ocupacion, horasDisponibles) {
    if (horasDisponibles.length === 0) {
      return {
        estado: 'completo',
        mensaje: 'No hay disponibilidad en el período solicitado',
        sugerencia: 'Considerar otro horario o fecha'
      };
    }
    
    if (ocupacion.porcentajeOcupacion > 80) {
      return {
        estado: 'limitado',
        mensaje: 'Disponibilidad limitada',
        sugerencia: `Horarios disponibles: ${horasDisponibles.slice(0, 3).join(', ')}`
      };
    }
    
    return {
      estado: 'disponible',
      mensaje: 'Buena disponibilidad',
      sugerencia: `Horarios disponibles: ${horasDisponibles.slice(0, 5).join(', ')}`
    };
  }

  minutosAHora(minutos) {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }
}
