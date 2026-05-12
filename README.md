# Sistema de Reservas - Terraza de Bar

Sistema especializado para la gestión de reservas en terrazas de bar con mesas flexibles y móviles.

## 🎯 Características Principales

### Para el Bar (Panel Interno)
- **Visualización clara** de todas las reservas del día
- **Optimización inteligente** de distribución de mesas
- **Plano visual 3×3** con mesas T1-T9
- **Análisis por turnos** (completo, primero, segundo)
- **Flexibilidad total** - el sistema sugiere, no impone

### Para Clientes
- **Proceso simple**: solo fecha, hora, personas y zona
- **Confirmación inmediata** con código de reserva
- **Sin complejidad**: no veen mesas ni planos

## 🏗️ Arquitectura

- **Frontend**: React + TailwindCSS
- **Backend**: Node.js + Express
- **Datos**: JSON local (fácilmente migrable a BD)
- **Estilo**: Profesional, sobrio y funcional

## 📋 Requisitos del Sistema

### Contexto Real del Bar
- 9 mesas lógicas (T1-T9)
- Cada mesa = 2 mesas físicas unidas
- Capacidad: 4-5 personas por mesa lógica
- Mesas móviles y unibles libremente

### Plano Lógico de Referencia (Fijo)
```
T3   T4   T9
T2       T5   T8
T1       T6   T7
```

### Reglas de Capacidad
- 1-4 personas → 1 mesa lógica
- 5-6 personas → 2 mesas lógicas  
- 7-10 personas → 3 mesas lógicas

## 🚀 Instalación y Puesta en Marcha

### 1. Instalar Dependencias
```bash
# Instalar dependencias principales
npm install

# Instalar dependencias del API
cd api && npm install

# Instalar dependencias del cliente
cd ../client && npm install
```

### 2. Iniciar el Sistema
```bash
# Desde la raíz del proyecto
npm run dev
```

Esto iniciará:
- API en http://localhost:3001
- Cliente en http://localhost:5173

### 3. Acceso a las Interfaces
- **Panel del Bar**: http://localhost:5173
- **Reservas de Clientes**: http://localhost:5173/reserva

## 📖 Uso del Sistema

### Panel del Bar

1. **Ver Reservas**: Lista clara de todas las reservas del día
2. **Seleccionar Turno**: Completo, primero (18:00-20:30) o segundo (20:30-23:00)
3. **Optimizar**: Pulsa "Colocar mesas" para generar propuesta
4. **Analizar**: Revisa el plano visual y distribución sugerida

### Flujo de Reservas de Clientes

1. **Selección**: Fecha, hora, número de personas, zona
2. **Datos**: Nombre, teléfono (opcional), notas (opcional)
3. **Confirmación**: Recepción inmediata de código de reserva

## 🔄 Flujo de Optimización

El sistema analiza:
- **Solapes horarios** entre reservas
- **Capacidad requerida** por cada reserva
- **Mesas contiguas** para grupos grandes
- **Espacio libre** optimizado

Genera una **propuesta visual** que el bar puede:
- ✅ Aceptar como referencia
- ✅ Modificar mentalmente
- ✅ Ignorar si prefiere otra distribución

## 🎨 Principios de Diseño

- **Orden y claridad** visual inmediata
- **Apoyo al personal**, no reemplazo
- **Inteligencia práctica** para el día a día
- **Realismo operativo** sin complejidad innecesaria
- **Flexibilidad preservada** del bar

## 📁 Estructura del Proyecto

```
reservas/
├── api/                    # Backend Node.js
│   ├── server.js          # Servidor principal
│   ├── package.json       # Dependencias API
│   └── data/              # Archivo de datos JSON
├── client/                # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   ├── context/       # Contexto de estado
│   │   └── App.jsx        # Aplicación principal
│   ├── package.json       # Dependencias cliente
│   └── vite.config.js     # Configuración Vite
├── shared/                # Código compartido
│   ├── types.js          # Tipos y constantes
│   └── utils.js          # Utilidades y lógica
└── package.json          # Configuración raíz
```

## 🔧 Personalización

### Añadir más zonas
Editar `shared/types.js`:
```javascript
export const ZONAS = {
  TERRAZA: 'terraza',
  INTERIOR: 'interior',  // Nueva zona
  BAR: 'bar'            // Nueva zona
};
```

### Modificar reglas de capacidad
Editar `shared/types.js`:
```javascript
export const REGLAS_CAPACIDAD = [
  { min: 1, max: 4, mesas: 1 },
  { min: 5, max: 6, mesas: 2 },
  { min: 7, max: 10, mesas: 3 },
  { min: 11, max: 15, mesas: 4 }  // Nueva regla
];
```

### Cambiar disposición de mesas
Editar `shared/types.js` en `PLANO_LOGICO`.

## 🚀 Producción

### Construir para producción
```bash
npm run build
```

### Iniciar en producción
```bash
npm start
```

## 📞 Soporte

El sistema está diseñado para ser intuitivo y autoexplicativo. En caso de dudas:

1. **Revisa este README**
2. **Explora la interfaz** - es visual y directa
3. **Prueba con datos de ejemplo** antes del uso real

---

**Diseñado por y para profesionales de la hostelería** 🍽️
