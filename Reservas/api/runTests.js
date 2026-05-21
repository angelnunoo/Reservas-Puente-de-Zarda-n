#!/usr/bin/env node

/**
 * Script de ejecución de tests
 * 
 * Ejecuta todos los tests del sistema de reservas
 */

import { ReservationTests } from './tests/reservationTests.js';

const tests = new ReservationTests();
tests.ejecutarTodos();
