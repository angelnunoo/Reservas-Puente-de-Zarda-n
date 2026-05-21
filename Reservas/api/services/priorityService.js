/**
 * PriorityService - Sistema de Prioridades
 * 
 * Gestiona reservas prioritarias, conflictos y fallbacks.
 * Capa externa que NO modifica el flujo principal.
 * 
 * Principios:
 * - NO modificar flujo principal
 - Todo es opcional con fallback seguro
 - Desacoplado y reversible
 */

import { ESTADOS_RESERVA } from '../../shared/types.js';

export class PriorityService {
  constructor() {
    this.prioridades = {
      VIP: 10,
      URGENTE: 8,
      NORMAL: 5,
      BAJA: 3
    };
  }

  /**
   * Asignar prioridad a una reserva
   * @param {Object} reserva - Datos de la reserva
   * @param {Object} opciones - Opciones de prioridad
   * @returns {Object} Reserva con prioridad asignada
   */
  asignarPrioridad(reserva, opciones = {}) {
    const prioridad = this.calcularPrioridad(reserva, opciones);
    
    return {
      ...reserva,
      prioridad: {
        nivel: prioridad.nivel,
        valor: prioridad.valor,
        razon: prioridad.razon,
        timestamp: new Date().toISOString()
      }
    };
  }

  /**
   * Gestionar conflictos entre reservas
   * @param {Array} reservas - Lista de reservas con conflictos
   * @returns {Object} Resolución de conflictos
   */
  gestionarConflictos(reservas) {
    const conflictos = this.identificarConflictos(reservas);
    const resolucion = this.generarResolucion(conflictos);
    
    return {
      conflictosDetectados: conflictos.length,
      conflictos,
      resolucion,
      reservasAjustadas: this.aplicarResolucion(reservas, resolucion)
    };
  }

  /**
   * Generar fallback cuando no hay disponibilidad
   * @param {Object} reserva - Reserva original
   * @param {Array} reservasExistentes - Reservas existentes
   * @returns {Object} Opciones de fallback
   */
  generarFallback(reserva, reservasExistentes) {
    const alternativas = this.generarAlternativasHorario(reserva, reservasExistentes);
    const sugerenciasZona = this.generarSugerenciasZona(reserva);
    const compensacion = this.generarCompensacion(reserva);
    
    return {
      exito: alternativas.length > 0 || sugerenciasZona.length > 0,
      alternativasHorario: alternativas,
      sugerenciasZona,
      compensacion,
      recomendacion: this.generarRecomendacionFallback(alternativas, sugerenciasZona)
    };
  }

  /**
   * Ordenar reservas por prioridad
   * @param {Array} reservas - Lista de reservas
   * @returns {Array} Reservas ordenadas por prioridad
   */
  ordenarPorPrioridad(reservas) {
    return reservas.sort((a, b) => {
      const prioridadA = a.prioridad?.valor || this.prioridades.NORMAL;
      const prioridadB = b.prioridad?.valor || this.prioridades.NORMAL;
      
      if (prioridadA !== prioridadB) {
        return prioridadB - prioridadA; // Mayor prioridad primero
      }
      
      // Si misma prioridad, ordenar por hora
      return a.hora.localeCompare(b.hora);
    });
  }

  /**
   * Validar si una reserva puede ser procesada según prioridad
   * @param {Object} reserva - Reserva a validar
   * @param {Array} reservasExistentes - Reservas existentes
   * @returns {Object} Resultado de validación
   */
  validarPrioridad(reserva, reservasExistentes) {
    const prioridad = reserva.prioridad?.valor || this.prioridades.NORMAL;
    const esPrioritaria = prioridad > this.prioridades.NORMAL;
    
    if (!esPrioritaria) {
      return {
        puedeProcesar: true,
        motivo: 'Prioridad normal'
      };
    }

    // Para reservas prioritarias, verificar disponibilidad especial
    const conflicto = this.verificarConflictoPrioritario(reserva, reservasExistentes);
    
    if (conflicto) {
      return {
        puedeProcesar: false,
        motivo: 'Conflicto con reserva de igual o mayor prioridad',
        conflicto
      };
    }
    
    return {
      puedeProcesar: true,
      motivo: 'Prioridad aceptada, sin conflictos'
    };
  }

  // ==================== MÉTODOS PRIVADOS ====================

  calcularPrioridad(reserva, opciones) {
    // Si se especifica prioridad explícita
    if (opciones.prioridad) {
      const nivel = opciones.prioridad.toUpperCase();
      if (this.prioridades[nivel]) {
        return {
          nivel,
          valor: this.prioridades[nivel],
          razon: 'Prioridad asignada manualmente'
        };
      }
    }

    // Calcular prioridad basada en características
    let valor = this.prioridades.NORMAL;
    let razon = 'Prioridad normal';
    let nivel = 'NORMAL';

    // Reservas grandes tienen prioridad
    if (reserva.personas >= 8) {
      valor = this.prioridades.URGENTE;
      nivel = 'URGENTE';
      razon = 'Grupo grande (8+ personas)';
    } else if (reserva.personas >= 6) {
      valor = this.prioridades.URGENTE - 1;
      nivel = 'URGENTE';
      razon = 'Grupo mediano (6-7 personas)';
    }

    // Reservas en horarios pico tienen prioridad
    const hora = parseInt(reserva.hora.split(':')[0]);
    if (hora >= 20 && hora <= 21) {
      valor = Math.max(valor, this.prioridades.URGENTE);
      nivel = 'URGENTE';
      razon = 'Horario pico (20:00-21:00)';
    }

    // Reservas con notas especiales
    if (reserva.notas && reserva.notas.toLowerCase().includes('vip')) {
      valor = this.prioridades.VIP;
      nivel = 'VIP';
      razon = 'Cliente VIP';
    }

    // Aplicar opciones adicionales
    if (opciones.urgente) {
      valor = this.prioridades.URGENTE;
      nivel = 'URGENTE';
      razon = 'Marcada como urgente';
    }

    return { nivel, valor, razon };
  }

  identificarConflictos(reservas) {
    const conflictos = [];
    
    for (let i = 0; i < reservas.length; i++) {
      for (let j = i + 1; j < reservas.length; j++) {
        const r1 = reservas[i];
        const r2 = reservas[j];
        
        if (this.seSolapan(r1, r2)) {
          const prioridad1 = r1.prioridad?.valor || this.prioridades.NORMAL;
          const prioridad2 = r2.prioridad?.valor || this.prioridades.NORMAL;
          
          if (prioridad1 === prioridad2) {
            conflictos.push({
              tipo: 'igual_prioridad',
              reserva1: r1.id,
              reserva2: r2.id,
              severidad: 'alta',
              accion: 'manual'
            });
          } else {
            const mayor = prioridad1 > prioridad2 ? r1 : r2;
            const menor = prioridad1 > prioridad2 ? r2 : r1;
            
            conflictos.push({
              tipo: 'diferente_prioridad',
              reservaPrioritaria: mayor.id,
              reservaMenor: menor.id,
              severidad: 'media',
              accion: 'reprogramar_menor'
            });
          }
        }
      }
    }
    
    return conflictos;
  }

  generarResolucion(conflictos) {
    const acciones = [];
    
    for (const conflicto of conflictos) {
      switch (conflicto.accion) {
        case 'reprogramar_menor':
          acciones.push({
            tipo: 'reprogramar',
            reservaId: conflicto.reservaMenor,
            sugerencia: 'Reprogramar a horario alternativo'
          });
          break;
        case 'manual':
          acciones.push({
            tipo: 'manual',
            reserva1: conflicto.reserva1,
            reserva2: conflicto.reserva2,
            sugerencia: 'Requiere intervención manual'
          });
          break;
      }
    }
    
    return acciones;
  }

  aplicarResolucion(reservas, resolucion) {
    const reservasAjustadas = [...reservas];
    
    for (const accion of resolucion) {
      if (accion.tipo === 'reprogramar') {
        const index = reservasAjustadas.findIndex(r => r.id === accion.reservaId);
        if (index !== -1) {
          reservasAjustadas[index] = {
            ...reservasAjustadas[index],
            estado: 'reprogramar_pendiente',
            notas: `${reservasAjustadas[index].notas || ''} [Reprogramación sugerida por sistema de prioridades]`
          };
        }
      }
    }
    
    return reservasAjustadas;
  }

  generarAlternativasHorario(reserva, reservasExistentes) {
    const alternativas = [];
    const horaActual = this.horaAMinutos(reserva.hora);
    
    // Buscar horarios cercanos (+/- 30, 60, 90 minutos)
    for (const offset of [30, 60, 90, -30, -60, -90]) {
      const nuevaHora = horaActual + offset;
      if (nuevaHora >= 18 * 60 && nuevaHora <= 23 * 60) {
        const horaStr = this.minutosAHora(nuevaHora);
        const reservaTest = { ...reserva, hora: horaStr };
        
        if (!this.tieneConflicto(reservaTest, reservasExistentes)) {
          alternativas.push({
            tipo: 'horario',
            valor: horaStr,
            motivo: 'Sin conflictos',
            diferencia: offset > 0 ? `+${offset} min` : `${offset} min`
          });
        }
      }
    }
    
    return alternativas.slice(0, 5);
  }

  generarSugerenciasZona(reserva) {
    // Por ahora solo terraza, pero preparado para扩展
    return [];
  }

  generarCompensacion(reserva) {
    return {
      mensaje: 'Lamentamos los inconvenientes',
      oferta: 'Ofrecemos bebida de bienvenida',
      descuento: '10% en primera consumición'
    };
  }

  generarRecomendacionFallback(alternativas, sugerenciasZona) {
    if (alternativas.length > 0) {
      return {
        accion: 'ofrecer_alternativas',
        mensaje: 'Horarios alternativos disponibles',
        opciones: alternativas.slice(0, 3)
      };
    }
    
    if (sugerenciasZona.length > 0) {
      return {
        accion: 'ofrecer_zona',
        mensaje: 'Otras zonas disponibles',
        opciones: sugerenciasZona
      };
    }
    
    return {
      accion: 'rechazar',
      mensaje: 'No hay disponibilidad alternativa',
      sugerencia: 'Probar otra fecha'
    };
  }

  verificarConflictoPrioritario(reserva, reservasExistentes) {
    const prioridadReserva = reserva.prioridad?.valor || this.prioridades.NORMAL;
    
    for (const existente of reservasExistentes) {
      if (existente.id === reserva.id) continue;
      if (existente.estado === ESTADOS_RESERVA.CANCELADA) continue;
      if (existente.fecha !== reserva.fecha) continue;
      
      const prioridadExistente = existente.prioridad?.valor || this.prioridades.NORMAL;
      
      if (this.seSolapan(reserva, existente) && prioridadExistente >= prioridadReserva) {
        return {
          reservaId: existente.id,
          prioridad: prioridadExistente,
          motivo: 'Conflicto con reserva de igual o mayor prioridad'
        };
      }
    }
    
    return null;
  }

  tieneConflicto(reserva, reservasExistentes) {
    for (const existente of reservasExistentes) {
      if (existente.id === reserva.id) continue;
      if (existente.estado === ESTADOS_RESERVA.CANCELADA) continue;
      if (existente.fecha !== reserva.fecha) continue;
      
      if (this.seSolapan(reserva, existente)) {
        return true;
      }
    }
    
    return false;
  }

  seSolapan(reserva1, reserva2) {
    const inicio1 = this.horaAMinutos(reserva1.hora);
    const fin1 = inicio1 + 120;
    const inicio2 = this.horaAMinutos(reserva2.hora);
    const fin2 = inicio2 + 120;
    
    return inicio1 < fin2 && inicio2 < fin1;
  }

  horaAMinutos(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  }

  minutosAHora(minutos) {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }
}
