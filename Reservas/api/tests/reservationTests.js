/**
 * Tests de Sistema de Reservas
 * 
 * Validación de estabilidad, coherencia y no regresión.
 * 
 * Escenarios probados:
 * - Reservas duplicadas
 * - Sobreocupación
 * - Alta carga
 * - Edge cases
 */

import { Reserva, ESTADOS_RESERVA, ZONAS } from '../../shared/types.js';
import { validarReserva } from '../../shared/utils.js';
import { ReservationEngine } from '../services/reservationEngine.js';
import { SystemStateService } from '../services/systemStateService.js';
import { PriorityService } from '../services/priorityService.js';

export class ReservationTests {
  constructor() {
    this.resultados = [];
  }

  /**
   * Ejecutar todos los tests
   */
  ejecutarTodos() {
    console.log('🧪 Iniciando tests del sistema de reservas...\n');
    
    this.testReservasDuplicadas();
    this.testSobreocupacion();
    this.testAltaCarga();
    this.testEdgeCases();
    this.testIntegracionServicios();
    
    this.reportarResultados();
  }

  /**
   * Test: Reservas duplicadas
   */
  testReservasDuplicadas() {
    console.log('📋 Test: Reservas duplicadas');
    
    const testCases = [
      {
        nombre: 'Misma fecha, hora y cliente',
        reserva1: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Juan', telefono: '123456' },
        reserva2: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Juan', telefono: '123456' },
        esperado: 'detectar_duplicado'
      },
      {
        nombre: 'Misma fecha y hora, cliente diferente',
        reserva1: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Juan', telefono: '123456' },
        reserva2: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Maria', telefono: '789012' },
        esperado: 'permitir'
      },
      {
        nombre: 'Misma fecha y cliente, hora diferente',
        reserva1: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Juan', telefono: '123456' },
        reserva2: { fecha: '2024-01-15', hora: '21:00', personas: 4, zona: ZONAS.TERRAZA, nombre: 'Juan', telefono: '123456' },
        esperado: 'permitir'
      }
    ];

    for (const testCase of testCases) {
      try {
        const r1 = new Reserva(testCase.reserva1);
        const r2 = new Reserva(testCase.reserva2);
        
        const esDuplicada = this.detectarDuplicada(r1, r2);
        const resultado = esDuplicada ? 'detectar_duplicado' : 'permitir';
        
        const exito = resultado === testCase.esperado;
        
        this.resultados.push({
          test: 'Reservas duplicadas',
          caso: testCase.nombre,
          exito,
          resultado,
          esperado: testCase.esperado
        });
        
        console.log(`  ${exito ? '✅' : '❌'} ${testCase.nombre}: ${resultado}`);
      } catch (error) {
        this.resultados.push({
          test: 'Reservas duplicadas',
          caso: testCase.nombre,
          exito: false,
          error: error.message
        });
        console.log(`  ❌ ${testCase.nombre}: Error - ${error.message}`);
      }
    }
    
    console.log('');
  }

  /**
   * Test: Sobreocupación
   */
  testSobreocupacion() {
    console.log('📋 Test: Sobreocupación');
    
    const testCases = [
      {
        nombre: 'Capacidad máxima (9 mesas)',
        reservas: this.generarReservas(9, '2024-01-15', '20:00'),
        esperado: 'ocupacion_completa'
      },
      {
        nombre: 'Exceso de capacidad (10 mesas)',
        reservas: this.generarReservas(10, '2024-01-15', '20:00'),
        esperado: 'sobreocupacion'
      },
      {
        nombre: 'Capacidad moderada (5 mesas)',
        reservas: this.generarReservas(5, '2024-01-15', '20:00'),
        esperado: 'ocupacion_moderada'
      }
    ];

    for (const testCase of testCases) {
      try {
        const stateService = new SystemStateService();
        const ocupacion = stateService.calcularOcupacion(testCase.reservas);
        
        let resultado;
        if (ocupacion.porcentajeOcupacion >= 100) {
          resultado = 'sobreocupacion';
        } else if (ocupacion.porcentajeOcupacion >= 90) {
          resultado = 'ocupacion_completa';
        } else {
          resultado = 'ocupacion_moderada';
        }
        
        const exito = resultado === testCase.esperado;
        
        this.resultados.push({
          test: 'Sobreocupación',
          caso: testCase.nombre,
          exito,
          resultado,
          esperado: testCase.esperado,
          detalles: ocupacion
        });
        
        console.log(`  ${exito ? '✅' : '❌'} ${testCase.nombre}: ${resultado} (${ocupacion.porcentajeOcupacion}%)`);
      } catch (error) {
        this.resultados.push({
          test: 'Sobreocupación',
          caso: testCase.nombre,
          exito: false,
          error: error.message
        });
        console.log(`  ❌ ${testCase.nombre}: Error - ${error.message}`);
      }
    }
    
    console.log('');
  }

  /**
   * Test: Alta carga
   */
  testAltaCarga() {
    console.log('📋 Test: Alta carga');
    
    const testCases = [
      {
        nombre: '100 reservas simultáneas',
        cantidad: 100,
        esperado: 'manejar_carga'
      },
      {
        nombre: 'Reservas en horarios pico',
        cantidad: 50,
        horarioPico: true,
        esperado: 'manejar_carga'
      }
    ];

    for (const testCase of testCases) {
      try {
        const inicio = Date.now();
        
        const reservas = [];
        for (let i = 0; i < testCase.cantidad; i++) {
          const hora = testCase.horarioPico 
            ? '20:00' 
            : `${18 + Math.floor(Math.random() * 5)}:${Math.random() < 0.5 ? '00' : '30'}`;
          
          reservas.push(new Reserva({
            fecha: '2024-01-15',
            hora,
            personas: Math.floor(Math.random() * 8) + 2,
            zona: ZONAS.TERRAZA,
            nombre: `Cliente ${i}`,
            telefono: `600000${i}`
          }));
        }
        
        const engine = new ReservationEngine();
        const colisiones = engine.detectarColisiones(
          reservas[0],
          reservas.slice(1)
        );
        
        const fin = Date.now();
        const duracion = fin - inicio;
        
        const exito = duracion < 1000; // Debe procesar en menos de 1 segundo
        
        this.resultados.push({
          test: 'Alta carga',
          caso: testCase.nombre,
          exito,
          resultado: 'manejar_carga',
          duracion: `${duracion}ms`,
          colisionesDetectadas: colisiones.tieneColisiones
        });
        
        console.log(`  ${exito ? '✅' : '❌'} ${testCase.nombre}: ${duracion}ms, ${colisiones.tieneColisiones ? 'colisiones' : 'sin colisiones'}`);
      } catch (error) {
        this.resultados.push({
          test: 'Alta carga',
          caso: testCase.nombre,
          exito: false,
          error: error.message
        });
        console.log(`  ❌ ${testCase.nombre}: Error - ${error.message}`);
      }
    }
    
    console.log('');
  }

  /**
   * Test: Edge cases
   */
  testEdgeCases() {
    console.log('📋 Test: Edge cases');
    
    const testCases = [
      {
        nombre: 'Reserva con 0 personas',
        reserva: { fecha: '2024-01-15', hora: '20:00', personas: 0, zona: ZONAS.TERRAZA },
        esperado: 'rechazar'
      },
      {
        nombre: 'Reserva con 11 personas (excede máximo)',
        reserva: { fecha: '2024-01-15', hora: '20:00', personas: 11, zona: ZONAS.TERRAZA },
        esperado: 'rechazar'
      },
      {
        nombre: 'Hora inválida',
        reserva: { fecha: '2024-01-15', hora: '25:00', personas: 4, zona: ZONAS.TERRAZA },
        esperado: 'rechazar'
      },
      {
        nombre: 'Fecha pasada',
        reserva: { fecha: '2020-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA },
        esperado: 'advertir'
      },
      {
        nombre: 'Sin nombre ni teléfono',
        reserva: { fecha: '2024-01-15', hora: '20:00', personas: 4, zona: ZONAS.TERRAZA },
        esperado: 'permitir'
      }
    ];

    for (const testCase of testCases) {
      try {
        const errores = validarReserva(testCase.reserva);
        const resultado = errores.length > 0 ? 'rechazar' : 'permitir';
        
        const exito = resultado === testCase.esperado;
        
        this.resultados.push({
          test: 'Edge cases',
          caso: testCase.nombre,
          exito,
          resultado,
          esperado: testCase.esperado,
          errores
        });
        
        console.log(`  ${exito ? '✅' : '❌'} ${testCase.nombre}: ${resultado} ${errores.length > 0 ? `(${errores.join(', ')})` : ''}`);
      } catch (error) {
        this.resultados.push({
          test: 'Edge cases',
          caso: testCase.nombre,
          exito: false,
          error: error.message
        });
        console.log(`  ❌ ${testCase.nombre}: Error - ${error.message}`);
      }
    }
    
    console.log('');
  }

  /**
   * Test: Integración de servicios
   */
  testIntegracionServicios() {
    console.log('📋 Test: Integración de servicios');
    
    try {
      const reservas = this.generarReservas(5, '2024-01-15', '20:00');
      
      // Test ReservationEngine
      const engine = new ReservationEngine();
      const nuevaReserva = { fecha: '2024-01-15', hora: '20:30', personas: 4, zona: ZONAS.TERRAZA };
      const sugerencia = engine.sugerirAsignacionOptima(nuevaReserva, reservas);
      
      const testEngine = sugerencia.exito || sugerencia.mesasSugeridas.length > 0;
      
      this.resultados.push({
        test: 'Integración',
        caso: 'ReservationEngine',
        exito: testEngine,
        resultado: 'sugerencia_generada'
      });
      console.log(`  ${testEngine ? '✅' : '❌'} ReservationEngine: ${testEngine ? 'sugerencia generada' : 'error'}`);
      
      // Test SystemStateService
      const stateService = new SystemStateService();
      const estado = stateService.obtenerEstadoCompleto(reservas, '2024-01-15', ZONAS.TERRAZA);
      
      const testState = estado.ocupacion && estado.reservasActivas;
      
      this.resultados.push({
        test: 'Integración',
        caso: 'SystemStateService',
        exito: testState,
        resultado: 'estado_calculado'
      });
      console.log(`  ${testState ? '✅' : '❌'} SystemStateService: ${testState ? 'estado calculado' : 'error'}`);
      
      // Test PriorityService
      const priorityService = new PriorityService();
      const reservaConPrioridad = priorityService.asignarPrioridad(nuevaReserva);
      
      const testPriority = reservaConPrioridad.prioridad && reservaConPrioridad.prioridad.nivel;
      
      this.resultados.push({
        test: 'Integración',
        caso: 'PriorityService',
        exito: testPriority,
        resultado: 'prioridad_asignada'
      });
      console.log(`  ${testPriority ? '✅' : '❌'} PriorityService: ${testPriority ? 'prioridad asignada' : 'error'}`);
      
    } catch (error) {
      this.resultados.push({
        test: 'Integración',
        caso: 'Servicios',
        exito: false,
        error: error.message
      });
      console.log(`  ❌ Integración: Error - ${error.message}`);
    }
    
    console.log('');
  }

  /**
   * Reportar resultados
   */
  reportarResultados() {
    const total = this.resultados.length;
    const exitosos = this.resultados.filter(r => r.exito).length;
    const fallidos = total - exitosos;
    const porcentaje = ((exitosos / total) * 100).toFixed(1);
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 RESUMEN DE TESTS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Total: ${total}`);
    console.log(`Exitosos: ${exitosos} (${porcentaje}%)`);
    console.log(`Fallidos: ${fallidos}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    if (fallidos > 0) {
      console.log('\n❌ Tests fallidos:');
      this.resultados
        .filter(r => !r.exito)
        .forEach(r => {
          console.log(`  - ${r.test}: ${r.caso}`);
          if (r.error) console.log(`    Error: ${r.error}`);
        });
    }
    
    console.log('\n✅ Tests completados');
  }

  // ==================== MÉTODOS PRIVADOS ====================

  detectarDuplicada(r1, r2) {
    return r1.fecha === r2.fecha &&
           r1.hora === r2.hora &&
           r1.nombre === r2.nombre &&
           r1.telefono === r2.telefono;
  }

  generarReservas(cantidad, fecha, hora) {
    const reservas = [];
    for (let i = 0; i < cantidad; i++) {
      reservas.push(new Reserva({
        fecha,
        hora,
        personas: 4,
        zona: ZONAS.TERRAZA,
        nombre: `Cliente ${i}`,
        telefono: `600000${i}`
      }));
    }
    return reservas;
  }
}

// Ejecutar tests si se ejecuta directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  const tests = new ReservationTests();
  tests.ejecutarTodos();
}
