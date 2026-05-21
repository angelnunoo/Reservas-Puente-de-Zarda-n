// Tipos compartidos para el sistema de reservas

export const ZONAS = {
  TERRAZA: 'terraza'
};

export const ESTADOS_RESERVA = {
  PENDIENTE: 'pendiente',
  CONFIRMADA: 'confirmada',
  CANCELADA: 'cancelada'
};

export const PLANO_LOGICO = {
  // Disposición fija de referencia 3x3
  layout: [
    ['T3', 'T4', 'T9'],
    ['T2', null, 'T5', 'T8'],
    ['T1', null, 'T6', 'T7']
  ],
  // Posiciones para visualización
  posiciones: {
    T1: { fila: 2, columna: 0 },
    T2: { fila: 1, columna: 0 },
    T3: { fila: 0, columna: 0 },
    T4: { fila: 0, columna: 1 },
    T5: { fila: 1, columna: 2 },
    T6: { fila: 2, columna: 2 },
    T7: { fila: 2, columna: 3 },
    T8: { fila: 1, columna: 3 },
    T9: { fila: 0, columna: 2 }
  }
};

// Reglas de capacidad
export const REGLAS_CAPACIDAD = [
  { min: 1, max: 4, mesas: 1 },
  { min: 5, max: 6, mesas: 2 },
  { min: 7, max: 10, mesas: 3 }
];

// Estructura de reserva
export class Reserva {
  constructor(data) {
    this.id = data.id || this.generarId();
    this.fecha = data.fecha;
    this.hora = data.hora;
    this.personas = parseInt(data.personas);
    this.zona = data.zona || ZONAS.TERRAZA;
    this.estado = data.estado || ESTADOS_RESERVA.PENDIENTE;
    this.nombre = data.nombre || '';
    this.apellidos = data.apellidos || '';
    this.telefono = data.telefono || '';
    this.notas = data.notas || '';
    this.mesasAsignadas = data.mesasAsignadas || [];
    this.creadaEn = data.creadaEn || new Date().toISOString();
  }

  generarId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  calcularMesasNecesarias() {
    const regla = REGLAS_CAPACIDAD.find(r => 
      this.personas >= r.min && this.personas <= r.max
    );
    return regla ? regla.mesas : 1;
  }

  aObjeto() {
    return {
      id: this.id,
      fecha: this.fecha,
      hora: this.hora,
      personas: this.personas,
      zona: this.zona,
      estado: this.estado,
      nombre: this.nombre,
      apellidos: this.apellidos,
      telefono: this.telefono,
      notas: this.notas,
      mesasAsignadas: this.mesasAsignadas,
      creadaEn: this.creadaEn
    };
  }
}

// Estructura de distribución de mesas
export class DistribucionMesas {
  constructor() {
    this.mesas = {};
    this.grupos = [];
    this.mesasLibres = [];
  }

  asignarMesa(reservaId, mesaId) {
    this.mesas[mesaId] = { reservaId, estado: 'ocupada' };
  }

  liberarMesa(mesaId) {
    delete this.mesas[mesaId];
  }

  estaOcupada(mesaId) {
    return this.mesas.hasOwnProperty(mesaId);
  }

  obtenerGrupoReserva(reservaId) {
    return this.grupos.find(g => g.reservaId === reservaId);
  }
}
