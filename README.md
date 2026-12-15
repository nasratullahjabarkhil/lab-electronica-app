# Práctica 3 — App de Gestión para Laboratorio de Electrónica

Aplicación móvil multiplataforma desarrollada con **React Native (Expo)**, **React Navigation** y **AsyncStorage** para la asignatura *Desarrollo Multiplataforma* (Universidad Camilo José Cela).

**Autor:** Nasratullah Jabarkhil

---

## Puesta en marcha

```bash
cd lab-electronica-app
npm install
npx expo start
```

- Pulsa `i` para abrir en Simulador iOS, `a` para Emulador Android, `w` para navegador Web, o escanea el código QR con la app **Expo Go** desde tu móvil físico.

---

## Estructura del proyecto

```
lab-electronica-app/
├── App.js                  # Punto de entrada: SafeAreaProvider + LabProvider + navegación
├── index.js                # Registro de la app (registerRootComponent)
├── app.json                # Configuración de Expo (nombre, iconos, plataformas)
├── assets/                 # Iconos y splash
└── src/
    ├── components/
    │   └── CalendarPicker.js   # Selector de fecha con calendario mensual
    ├── constants/theme.js      # Colores, espaciados y estilos comunes
    ├── context/LabContext.js   # Estado global + lógica de negocio + AsyncStorage
    ├── data/seedData.js        # Datos de demostración iniciales
    ├── navigation/AppNavigator.js  # Stack (login/registro) + Tabs (app)
    ├── screens/
    │   ├── auth/LoginScreen.js, RegisterScreen.js
    │   ├── ShiftsScreen.js         # Turnos docentes
    │   ├── FreeAccessScreen.js     # Acceso libre y reservas
    │   ├── InventoryScreen.js      # Inventario, préstamos y previsión
    │   ├── WorkstationsScreen.js   # Puestos e incidencias
    │   └── ProfileScreen.js        # Perfil, aforo y restaurar datos
    └── utils/timeUtils.js      # Horas, fechas y detección de solapamientos
```

---

## Roles de usuario y Cuentas de prueba

La aplicación incluye **Registro completo** (nombre, correo, contraseña y rol) e **Inicio de sesión**, además de 3 cuentas precargadas con autocompletado rápido en la pantalla de Login para facilitar la demostración oral:

| Rol | Correo | Contraseña | Permisos principales |
| --- | --- | --- | --- |
| **Administrador** | `admin@ucjc.edu` | `1234` | Control total de turnos, ajuste de aforo máximo, inventario, asignación de puestos y apertura/cierre de partes de reparación. |
| **Profesor** | `profesor@ucjc.edu` | `1234` | Gestión de turnos docentes, inventario, previsión de stock por asignatura, asignación de puestos y gestión de incidencias. |
| **Alumno** | `alumno@ucjc.edu` | `1234` | Consulta de turnos docentes, reserva y cancelación de plazas/puestos en franjas de acceso libre, solicitud de préstamos y notificación de averías. |

---

## Cobertura de Requisitos Funcionales

1. **Turnos de profesores y asignaturas (`src/screens/ShiftsScreen.js`)**
   - Crear, editar y eliminar turnos fijos (asignatura, profesor, grupo, día, franja horaria).
   - Vista **Calendario** (se abre un calendario mensual y se elige la fecha) y lista semanal completa.
   - Validación automática anti-solapamientos (`src/utils/timeUtils.js`).

2. **Turnos de acceso libre (`src/screens/FreeAccessScreen.js`)**
   - Calendario para elegir la fecha (no permite fines de semana ni días pasados) y detección automática de franjas libres sin clase docente.
   - Las reservas se guardan con fecha concreta (`date: "YYYY-MM-DD"`).
   - Reserva de puesto operativo concreto y cancelación de reserva.
   - Control de aforo máximo en tiempo real (configurable por el administrador).

3. **Inventario (`src/screens/InventoryScreen.js`)**
   - Listado de material (nombre, categoría, cantidad, estado, ubicación) con búsqueda y filtros.
   - Alta, baja y modificación de material.
   - Registro de préstamos y devoluciones sincronizado con el stock disponible, con avisos automáticos de stock bajo.
   - Botón rápido para marcar/desmarcar componentes como defectuosos.
   - Previsión de materiales necesarios por asignatura indicando si el stock actual lo cubre.

4. **Puestos de trabajo (`src/screens/WorkstationsScreen.js`)**
   - Mapa visual por bancadas (Norte / Sur) y vista de lista con estados (`libre`, `ocupado`, `reservado`, `averiado`).
   - Asignación de puestos a turnos docentes o reservas activas.
   - Notificación de incidencias en cualquier puesto.
   - Apertura y cierre de partes de incidente (`REP-2026-XXX`) para la reparación de equipos.

---

## Cobertura de Requisitos Técnicos

- **React Native + Expo** con interfaz adaptada a Android e iOS (`SafeAreaView`, `useSafeAreaInsets`, `KeyboardAvoidingView`).
- **Componentes funcionales y Hooks**: `useState`, `useEffect`, `useContext`, `useMemo`, `createContext`.
- **Navegación**: `@react-navigation/native`, `@react-navigation/native-stack` y `@react-navigation/bottom-tabs` con badges dinámicos.
- **Listas**: renderizadas con `FlatList` (`keyExtractor` único) y `.map()` con `key` única.
- **Persistencia local**: `@react-native-async-storage/async-storage` centralizada en `src/context/LabContext.js` (incluye opción para restaurar los datos de demostración desde *Perfil*).

