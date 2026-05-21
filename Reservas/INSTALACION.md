# Guía de Instalación - Sistema de Reservas

## 📋 Requisitos Previos

Antes de instalar el sistema, necesitas tener instalado:

### 1. Node.js (versión 16 o superior)
**Descarga:** https://nodejs.org/

**Verificar instalación:**
```bash
node --version
npm --version
```

Si no tienes Node.js, descarga e instala:
- Windows: Descarga el instalador desde nodejs.org
- macOS: Usa Homebrew: `brew install node`
- Linux: Usa tu gestor de paquetes

### 2. Git (opcional, para control de versiones)
**Descarga:** https://git-scm.com/

## 🚀 Proceso de Instalación

### Paso 1: Instalar Node.js
1. Ve a https://nodejs.org/
2. Descarga la versión LTS (Long Term Support)
3. Ejecuta el instalador
4. Sigue las instrucciones del instalador
5. Reinicia tu terminal/sistema

### Paso 2: Verificar instalación
Abre una terminal y ejecuta:
```bash
node --version
npm --version
```

Deberías ver números de versión (ej: v18.17.0, 9.6.7)

### Paso 3: Instalar el sistema
```bash
# Navega al directorio del proyecto
cd c:/Users/NunoAngel/Desktop/Reservas

# Instala dependencias principales
npm install

# Instala dependencias del API
cd api
npm install

# Instala dependencias del cliente
cd ../client
npm install

# Vuelve al directorio raíz
cd ..
```

### Paso 4: Iniciar el sistema
```bash
# Desde el directorio raíz
npm run dev
```

Esto iniciará:
- **API**: http://localhost:3001
- **Cliente**: http://localhost:5173

## 🌐 Acceso al Sistema

Una vez iniciado:

1. **Panel del Bar**: http://localhost:5173
   - Para gestionar reservas y optimizar mesas

2. **Reservas de Clientes**: http://localhost:5173/reserva
   - Para que los clientes hagan reservas

## 🔧 Si algo no funciona

### Problema: "npm no está reconocido"
**Solución:** Instala Node.js desde https://nodejs.org/

### Problema: "Error al instalar dependencias"
**Solución:**
```bash
# Limpia caché de npm
npm cache clean --force

# Elimina node_modules si existe
rmdir /s node_modules

# Vuelve a instalar
npm install
```

### Problema: "Puerto en uso"
**Solución:** Cambia el puerto en `api/server.js`:
```javascript
const PORT = process.env.PORT || 3002; // Cambia a otro puerto
```

### Problema: "Error de permisos" (macOS/Linux)
**Solución:**
```bash
# Usa npx si npm da problemas de permisos
npx npm install
```

## 📱 Prueba Rápida

Una vez que el sistema esté funcionando:

1. **Prueba el panel del bar:**
   - Ve a http://localhost:5173
   - Deberías ver el panel de control

2. **Prueba una reserva:**
   - Ve a http://localhost:5173/reserva
   - Completa el formulario de reserva
   - Confirma que se crea correctamente

3. **Prueba la optimización:**
   - Vuelve al panel del bar
   - Haz una reserva para hoy
   - Pulsa "Colocar mesas"
   - Deberías ver el plano visual

## 🎯 Siguientes Pasos

Una vez que el sistema esté funcionando:

1. **Explora el panel del bar**
2. **Crea algunas reservas de prueba**
3. **Prueba la optimización de mesas**
4. **Familiarízate con la interfaz**

## 🆘 Ayuda Adicional

Si tienes problemas durante la instalación:

1. **Verifica que Node.js esté instalado correctamente**
2. **Asegúrate de estar en el directorio correcto**
3. **Revisa que no haya firewalls bloqueando los puertos**
4. **Intenta reiniciar el sistema después de instalar Node.js**

---

**¡Listo! Una vez instalado, tendrás un sistema completo de reservas para tu terraza.** 🍽️
