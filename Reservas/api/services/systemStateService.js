/**
 * SystemStateService - Servicio de Estado del Sistema
 * 
 * Calcula métricas en tiempo real del sistema de reservas.
 * Proporciona análisis de ocupación, tendencias y disponibilidad.
 * 
 * Principios:
 * - NO modifica lógica core existente
 * - Output estructurado y reutilizable
 * - Desacoplado y reversible
 */

import { PLANO_LOGICO, ESTADOS_RESERVA, REGLAS_CAPACIDAD } from '../../shared/types.js';

export class SystemStateService {
  constructor() {
    this.plano = PLANO_LOGICO;
    this.reglas = REGLAS_CAPACIDAD;
  }

  /**
   * Obtener estado completo del sistema para una fecha y zona
   * @param {Array} reservas - Todas las reservas
   * @param {string} fecha - Fecha a analizar
   * @param {string} zona - Zona a analizar
   * @returns {Object} Estado completo del sistema
   */
  obtenerEstadoCompleto(reservas, fecha, zona) {
    try {
      const reservasFiltradas = this.filtrarReservas(reservas, fecha, zona);
      
      return {
        fecha,
        zona,
        timestamp: new Date().toISOString(),
        ocupacion: this.calcularOcupacion(reservasFiltradas),
        reservasActivas: this.calcularReservasActivas(reservasFiltradas),
        horasPico: this.identificarHorasPico(reservasFiltradas),
        disponibilidad: this.calcularDisponibilidadEstimada(reservasFiltradas),
        tendencias: this.analizarTendencias(reservas, fecha, zona),
        alertas: this.generarAlertas(reservasFiltradas)
      };
    } catch (error) {
      console.error('Error en obtenerEstadoCompleto:', error);
      return {
        error: 'Error al calcular estado del sistema',
        fecha,
        zona
      };
    }
  }

  /**
   * Calcular porcentaje de ocupación
   * @param {Array} reservas - Reservas filtradas
   * @returns {Object} Métricas de ocupación
   */
  calcularOcupacion(reservas) {
    const totalMesas = Object.keys(this.plano.posiciones).length;
    const mesasOcupadas = this.calcularMesasOcupadas(reservas);
    const porcentajeOcupacion = (mesasOcupadas / totalMesas) * 100;

    return {
      totalMesas,
      mesasOcupadas,
      mesasLibres: totalMesas - mesasOcupadas,
      porcentajeOcupacion: Math.round(porcentajeOcupacion * 10) / 10,
      nivel: this.clasificarNivelOcupacion(porcentajeOcupacion),
      porHora: this.calcularOcupacionPorHora(reservas)
    };
  }

  /**
   * Calcular número de reservas activas
   * @param {Array} reservas - Reservas filtradas
   * @returns {Object} Métricas de reservas activas
   */
  calcularReservasActivas(reservas) {
    const ahora = new Date();
    const hoy = ahora.toISOString().split('T')[0];
    const horaActual = ahora.getHours() * 60 + ahora.getMinutes();

    const activasAhora = reservas.filter(r => {
      if (r.fecha !== hoy) return false;
      if (r.estado === ESTADOS_RESERVA.CANCELADA) return false;
      
      const horaReserva = this.horaAMinutos(r.hora);
      const finReserva = horaReserva + 120;
      
      return horaReserva <= horaActual && finReserva > horaActual;
    });

    const pendientesHoy = reservas.filter(r => 
      r.fecha === hoy && 
      r.estado === ESTADOS_RESERVA.PENDIENTE
    );

    const confirmadasHoy = reservas.filter(r => 
      r.fecha === hoy && 
      r.estado === ESTADOS_RESERVA.CONFIRMADA
    );

    return {
      total: reservas.length,
      activasAhora: activasAhora.length,
      pendientes: pendientesHoy.length,
      confirmadas: confirmadasHoy.length,
      canceladas: reservas.filter(r => r.estado === ESTADOS_RESERVA.CANCELADA).length,
      totalPersonas: reservas.reduce((sum, r) => sum + r.personas, 0),
      personasActivas: activasAhora.reduce((sum, r) => sum + r.personas, 0)
    };
  }

  /**
   * Identificar horas pico
   * @param {Array} reservas - Reservas filtradas
   * @returns {Array} Horas pico ordenadas
   */
  identificarHorasPico(reservas) {
    const porHora = {};
    
    for (const reserva of reservas) {
      if (reserva.estado === ESTADOS_RESERVA.CANCELADA) continue;
      
      const hora = reserva.hora.split(':')[0];
      porHora[hora] = (porHora[hora] || 0) + reserva.personas;
    }

    return Object.entries(porHora)
      .map(([hora, personas]) => ({
        hora: `${hora}:00`,
        personas,
        nivel: this.clasificarNivelHoraPico(personas)
      }))
      .sort((a, b) => b.personas - a.personas);
  }

  /**
   * Calcular disponibilidad estimada
   * @param {Array} reservas - Reservas filtradas
   * @returns {Object} Disponibilidad estimada
   */
  calcularDisponibilidadEstimada(reservas) {
    const ocupacion = this.calcularOcupacion(reservas);
    const horasPico = this.identificarHorasPico(reservas);
    
    const horasDisponibles = this.calcularHorasDisponibles(reservas);
    const mejorHorario = this.encontrarMejorHorario(horasDisponibles);
    
    return {
      estado: this.clasificarEstadoDisponibilidad(ocupacion.porcentajeOcupacion),
      horasDisponibles: horasDisponibles.length,
      horasDisponiblesLista: horasDisponibles.slice(0, 10),
      mejorHorario,
      capacidadRestante: ocupacion.mesasLibres * 4, // Asumiendo 4 personas por mesa
      recomendacion: this.generarRecomendacionDisponibilidad(ocupacion, horasDisponibles)
    };
  }

  /**
   * Analizar tendencias
   * @param {Array} reservas - Todas las reservas
   * @param {string} fecha - Fecha actual
   * @param {string} zona - Zona
   * @returns {Object} Análisis de tendencias
   */
  analizarTendencias(reservas, fecha, zona) {
    const fechaActual = new Date(fecha);
    const ultimos7Dias = [];
    
    for (let i = 6; i >= 0; i--) {
      const fechaAnalisis = new Date(fechaActual);
      fechaAnalisis.setDate(fechaAnalisis.getDate() - i);
      const fechaStr = fechaAnalisis.toISOString().split('T')[0];
      
      const reservasDia = reservas.filter(r => 
        r.fecha === fechaStr && 
        r.zona === zona &&
        r.estado !== ESTADOS_RESERVA.CANCELADA
      );
      
      ultimos7Dias.push({
        fecha: fechaStr,
        totalReservas: reservasDia.length,
        totalPersonas: reservasDia.reduce((sum, r) => sum + r.personas, 0)
      });
    }

    const tendencia = this.calcularTendencia(ultimos7Dias);
    
    return {
      ultimos7Dias,
      tendencia,
      promedioDiario: ultimos7Dias.reduce((sum, d) => sum + d.totalReservas, 0) / 7,
      promedioPersonas: ultimos7Dias.reduce((sum, d) => sum + d.totalPersonas, 0) / 7
    };
  }

  /**
   * Generar alertas del sistema
   * @param {Array} reservas - Reservas filtradas
   * @returns {Array} Alertas generadas
   */
  generarAlertas(reservas) {
    const alertas = [];
    const ocupacion = this.calcularOcupacion(reservas);

    // Alerta de alta ocupación
    if (ocupacion.porcentajeOcupacion > 80) {
      alertas.push({
        tipo: 'ocupacion_alta',
        severidad: ocupacion.porcentajeOcupacion > 90 ? 'critica' : 'alta',
        mensaje: `Ocupación del ${ocupacion.porcentajeOcupacion}%`,
        recomendacion: 'Considerar limitar nuevas reservas'
      });
    }

    // Alerta de solapamientos
    const solapamientos = this.detectarSolapamientos(reservas);
    if (solapamientos.length > 0) {
      alertas.push({
        tipo: 'solapamientos',
        severidad: 'media',
        mensaje: `${solapamientos.length} solapamientos detectados`,
        detalles: solapamientos
      });
    }

    // Alerta de grupos grandes
    const gruposGrandes = reservas.filter(r => r.personas >= 7);
    if (gruposGrandes.length > 0) {
      alertas.push({
        tipo: 'grupos_grandes',
        severidad: 'baja',
        mensaje: `${gruposGrandes.length} grupos grandes (${gruposGrandes.length}+ personas)`,
        detalles: gruposGrandes.map(r => ({ hora: r.hora, personas: r.personas }))
      });
    }

    return alertas;
  }

  // ==================== MÉTODOS PRIVADOS ====================

  filtrarReservas(reservas, fecha, zona) {
    return reservas.filter(r => 
      r.fecha === fecha && 
      r.zona === zona &&
      r.estado !== ESTADOS_RESERVA.CANCELADA
    );
  }

  calcularMesasOcupadas(reservas) {
    const totalMesas = Object.keys(this.plano.posiciones).length;
    const mesasOcupadas = reservas.reduce((sum, reserva) => {
      return sum + this.calcularMesasNecesarias(reserva.personas);
    }, 0);

    return Math.min(totalMesas, mesasOcupadas);
  }

  calcularMesasNecesarias(personas) {
    const regla = this.reglas.find(r => 
      personas >= r.min && personas <= r.max
    );
    return regla ? regla.mesas : 1;
  }

  clasificarNivelOcupacion(porcentaje) {
    if (porcentaje >= 90) return 'crítico';
    if (porcentaje >= 70) return 'alto';
    if (porcentaje >= 50) return 'medio';
    if (porcentaje >= 30) return 'bajo';
    return 'muy_bajo';
  }

  clasificarNivelHoraPico(personas) {
    if (personas >= 20) return 'muy_alto';
    if (personas >= 15) return 'alto';
    if (personas >= 10) return 'medio';
    return 'bajo';
  }

  calcularOcupacionPorHora(reservas) {
    const porHora = {};
    
    for (const reserva of reservas) {
      if (reserva.estado === ESTADOS_RESERVA.CANCELADA) continue;
      
      const hora = reserva.hora.split(':')[0];
      porHora[hora] = (porHora[hora] || 0) + reserva.personas;
    }

    return Object.entries(porHora)
      .map(([hora, personas]) => ({ hora: `${hora}:00`, personas }))
      .sort((a, b) => a.hora.localeCompare(b.hora));
  }

  horaAMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  }

  calcularHorasDisponibles(reservas) {
    const disponibles = [];
    const horaInicio = 18 * 60; // 18:00
    const horaFin = 23 * 60 + 59; // 23:59
    
    for (let hora = horaInicio; hora <= horaFin; hora += 30) {
      const horaStr = this.minutosAHora(hora);
      const estaDisponible = this.verificarDisponibilidadHora(horaStr, reservas);
      
      if (estaDisponible) {
        disponibles.push(horaStr);
      }
    }
    
    return disponibles;
  }

  verificarDisponibilidadHora(hora, reservas) {
    const horaMinutos = this.horaAMinutos(hora);
    
    for (const reserva of reservas) {
      if (reserva.estado === ESTADOS_RESERVA.CANCELADA) continue;
      
      const horaReserva = this.horaAMinutos(reserva.hora);
      const finReserva = horaReserva + 120;
      
      if (horaMinutos >= horaReserva && horaMinutos < finReserva) {
        return false;
      }
    }
    
    return true;
  }

  encontrarMejorHorario(horasDisponibles) {
    if (horasDisponibles.length === 0) return null;
    
    // Preferir horarios alrededor de las 20:00
    const horaObjetivo = 20 * 60;
    let mejorHora = horasDisponibles[0];
    let mejorDiferencia = Infinity;
    
    for (const hora of horasDisponibles) {
      const horaMinutos = this.horaAMinutos(hora);
      const diferencia = Math.abs(horaMinutos - horaObjetivo);
      
      if (diferencia < mejorDiferencia) {
        mejorDiferencia = diferencia;
        mejorHora = hora;
      }
    }
    
    return mejorHora;
  }

  clasificarEstadoDisponibilidad(porcentajeOcupacion) {
    if (porcentajeOcupacion >= 90) return 'completo';
    if (porcentajeOcupacion >= 70) return 'limitado';
    if (porcentajeOcupacion >= 50) return 'moderado';
    return 'disponible';
  }

  generarRecomendacionDisponibilidad(ocupacion, horasDisponibles) {
    if (horasDisponibles.length === 0) {
      return {
        accion: 'rechazar',
        mensaje: 'No hay disponibilidad',
        sugerencia: 'Sugerir otra fecha'
      };
    }
    
    if (ocupacion.porcentajeOcupacion > 80) {
      return {
        accion: 'revisar',
        mensaje: 'Disponibilidad limitada',
        sugerencia: `Horarios disponibles: ${horasDisponibles.slice(0, 3).join(', ')}`
      };
    }
    
    return {
      accion: 'aceptar',
      mensaje: 'Buena disponibilidad',
      sugerencia: `Horarios disponibles: ${horasDisponibles.slice(0, 5).join(', ')}`
    };
  }

  calcularTendencia(ultimos7Dias) {
    if (ultimos7Dias.length < 2) return 'estable';
    
    const primeros3 = ultimos7Dias.slice(0, 3).reduce((sum, d) => sum + d.totalReservas, 0) / 3;
    const ultimos3 = ultimos7Dias.slice(-3).reduce((sum, d) => sum + d.totalReservas, 0) / 3;
    
    const diferencia = ultimos3 - primeros3;
    const porcentajeCambio = (diferencia / primeros3) * 100;
    
    if (porcentajeCambio > 20) return 'creciente';
    if (porcentajeCambio < -20) return 'decreciente';
    return 'estable';
  }

  detectarSolapamientos(reservas) {
    const solapamientos = [];
    
    for (let i = 0; i < reservas.length; i++) {
      for (let j = i + 1; j < reservas.length; j++) {
        const r1 = reservas[i];
        const r2 = reservas[j];
        
        if (this.seSolapan(r1, r2)) {
          solapamientos.push({
            reserva1: { hora: r1.hora, personas: r1.personas },
            reserva2: { hora: r2.hora, personas: r2.personas }
          });
        }
      }
    }
    
    return solapamientos;
  }

  seSolapan(reserva1, reserva2) {
    if (reserva1.fecha !== reserva2.fecha) return false;
    if (reserva1.zona && reserva2.zona && reserva1.zona !== reserva2.zona) return false;
    return true;
  }

  minutosAHora(minutos) {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }
}
