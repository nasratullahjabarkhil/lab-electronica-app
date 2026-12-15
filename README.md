<div align="center">

# 🔬 Lab Electrónica — App de gestión del laboratorio

**Práctica de Evaluación Continua 3 · Desarrollo Multiplataforma · Universidad Camilo José Cela**

Aplicación móvil multiplataforma (Android, iOS y web) hecha con **React Native + Expo** para gestionar el laboratorio de electrónica: turnos docentes, acceso libre con reservas, inventario de material y puestos de trabajo.

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![React Navigation](https://img.shields.io/badge/React%20Navigation-7-6B52AE)
![AsyncStorage](https://img.shields.io/badge/Persistencia-AsyncStorage-2563EB)
![Plataformas](https://img.shields.io/badge/Plataformas-Android%20%7C%20iOS%20%7C%20Web-16A34A)

<img src="docs/screenshots/01-login.png" width="230" alt="Pantalla de inicio de sesión"/>
<img src="docs/screenshots/03-calendario-modal.png" width="230" alt="Calendario para elegir la fecha"/>
<img src="docs/screenshots/09-puestos-mapa.png" width="230" alt="Mapa de puestos de trabajo"/>

</div>

---

## 📋 Índice

- [Funcionalidades](#-funcionalidades)
- [Capturas de pantalla](#-capturas-de-pantalla)
- [Roles y cuentas de prueba](#-roles-y-cuentas-de-prueba)
- [Puesta en marcha](#-puesta-en-marcha)
- [Tecnologías y librerías](#-tecnologías-y-librerías)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Cobertura del enunciado](#-cobertura-del-enunciado)
- [Autor](#-autor)

---

## ✨ Funcionalidades

| Módulo | Qué permite hacer |
| --- | --- |
| 🔐 **Login y registro** | Registro con nombre, correo, contraseña y rol. Inicio de sesión y cuentas de prueba que se autocompletan con un toque. |
| 📅 **Turnos docentes** | Crear, editar y eliminar turnos fijos (asignatura, profesor, grupo, día y franja). Vista **Calendario** (se abre un calendario mensual y se elige la fecha) y **lista semanal**. Detección automática de **solapamientos**. |
| 🕒 **Acceso libre** | Calendario para elegir el día (sin fines de semana ni días pasados). Muestra las franjas libres sin clase, el **aforo** en tiempo real (el administrador puede cambiar el máximo) y permite **reservar un puesto concreto** y cancelar la reserva. |
| 📦 **Inventario** | Material con categoría, cantidad, estado y ubicación. Búsqueda y filtros, alta/baja/modificación, **préstamos y devoluciones** que actualizan el stock, avisos de **stock bajo**, marcado de **defectuosos** y **previsión de material por asignatura**. |
| 🖥️ **Puestos de trabajo** | **Mapa visual** por bancadas y lista con estados (`libre`, `ocupado`, `reservado`, `averiado`). Asignación a turnos o reservas, **notificación de incidencias** y **partes de reparación** (`REP-2026-XXX`). |
| 👤 **Perfil** | Datos del usuario, resumen del laboratorio, restaurar datos de ejemplo y cerrar sesión. |

Todos los datos se guardan en el dispositivo con **AsyncStorage**, así que se mantienen al cerrar la app.

---

## 📱 Capturas de pantalla

### Turnos docentes

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/02-turnos-calendario.png" width="220"/><br/><sub><b>Vista calendario</b> (día elegido)</sub></td>
    <td align="center"><img src="docs/screenshots/03-calendario-modal.png" width="220"/><br/><sub><b>Calendario mensual</b> con días con actividad</sub></td>
    <td align="center"><img src="docs/screenshots/04-turnos-semana.png" width="220"/><br/><sub><b>Lista semanal</b> de turnos fijos</sub></td>
    <td align="center"><img src="docs/screenshots/05-nuevo-turno.png" width="220"/><br/><sub><b>Nuevo turno</b> con franjas rápidas</sub></td>
  </tr>
</table>

### Acceso libre y reservas

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/06-acceso-libre.png" width="220"/><br/><sub><b>Franjas libres</b> y aforo (alumno)</sub></td>
    <td align="center"><img src="docs/screenshots/12-reservar-puesto.png" width="220"/><br/><sub><b>Reserva de un puesto</b> concreto</sub></td>
  </tr>
</table>

### Inventario

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/07-inventario.png" width="220"/><br/><sub><b>Material</b> con filtros y avisos de stock</sub></td>
    <td align="center"><img src="docs/screenshots/08-prestamos.png" width="220"/><br/><sub><b>Préstamos</b> y devoluciones</sub></td>
  </tr>
</table>

### Puestos de trabajo, perfil y login

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/09-puestos-mapa.png" width="220"/><br/><sub><b>Mapa visual</b> por bancadas</sub></td>
    <td align="center"><img src="docs/screenshots/10-partes.png" width="220"/><br/><sub><b>Incidencias y partes</b> de reparación</sub></td>
    <td align="center"><img src="docs/screenshots/11-perfil.png" width="220"/><br/><sub><b>Perfil</b> y resumen del laboratorio</sub></td>
    <td align="center"><img src="docs/screenshots/01-login.png" width="220"/><br/><sub><b>Login</b> con cuentas de prueba</sub></td>
  </tr>
</table>

---

## 👥 Roles y cuentas de prueba

La app trae 3 cuentas precargadas. En la pantalla de login basta con pulsar una para autocompletar el correo y la contraseña.

| Rol | Correo | Contraseña | Permisos principales |
| --- | --- | --- | --- |
| **Administrador** | `admin@ucjc.edu` | `1234` | Control total: turnos, aforo máximo, inventario, asignación de puestos y apertura/cierre de partes de reparación. |
| **Profesor** | `profesor@ucjc.edu` | `1234` | Turnos docentes, inventario, previsión de material por asignatura, asignación de puestos e incidencias. |
| **Alumno** | `alumno@ucjc.edu` | `1234` | Consultar turnos, reservar y cancelar puestos en acceso libre, pedir préstamos y notificar averías. |

---

## 🚀 Puesta en marcha

**Requisitos:** Node.js (versión LTS) y npm. Para probar en el móvil, la app **Expo Go**.

```bash
git clone <url-de-este-repositorio>
cd lab-electronica-app
npm install
npx expo start
```

En la terminal de Expo:

- `a` → emulador Android
- `i` → simulador iOS (solo macOS)
- `w` → navegador web
- o escanea el **código QR** con **Expo Go** desde el móvil (misma red Wi-Fi).

> 💡 Desde **Perfil → Restaurar datos de ejemplo** se vuelve al estado inicial de la demo.

---

## 🛠️ Tecnologías y librerías

| Librería | Para qué se usa |
| --- | --- |
| [`expo`](https://expo.dev) ~58 | Entorno de desarrollo, compilación y ejecución en Expo Go |
| `react-native` 0.88 · `react` 19 | Base de la app: componentes funcionales y hooks |
| `@react-navigation/native` · `native-stack` · `bottom-tabs` | Navegación: stack de login/registro y pestañas inferiores con badges |
| `@react-native-async-storage/async-storage` | Persistencia local de todos los datos |
| `@expo/vector-icons` (Ionicons) | Iconos de la interfaz |
| `react-native-safe-area-context` · `react-native-screens` | Respetar notch/barras del sistema y pantallas nativas |
| `react-native-web` · `react-dom` | Ejecutar la misma app en el navegador |
| `expo-status-bar` | Barra de estado |

El **calendario** (`CalendarPicker`) está hecho a mano en JavaScript, sin librerías externas.

**Conceptos de React Native aplicados:** `View`, `Text`, `TextInput`, `TouchableOpacity`/`Pressable`, `Modal`, `FlatList` (con `keyExtractor`), `ScrollView`, `KeyboardAvoidingView`, `SafeAreaView`, `StyleSheet` y Flexbox; hooks `useState`, `useEffect`, `useMemo`, `useContext` y `createContext` para el estado global.

---

## 📁 Estructura del proyecto

```
lab-electronica-app/
├── App.js                  # Punto de entrada: SafeAreaProvider + LabProvider + navegación
├── index.js                # Registro de la app (registerRootComponent)
├── app.json                # Configuración de Expo (nombre, iconos, plataformas)
├── assets/                 # Iconos y splash
├── docs/screenshots/       # Capturas usadas en este README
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

**Flujo de datos:** las pantallas leen y modifican el estado con `useLab()` (hook del contexto). `LabContext` valida cada operación (solapamientos, aforo, stock…), actualiza el estado y lo guarda en AsyncStorage.

---

## ✅ Cobertura del enunciado

### Requisitos funcionales

1. **Turnos de profesores y asignaturas** — [`ShiftsScreen.js`](src/screens/ShiftsScreen.js)
   - Crear, editar y eliminar turnos fijos (asignatura, profesor, grupo, día y franja horaria).
   - Vista **Calendario** y lista semanal completa.
   - Validación automática de solapamientos ([`timeUtils.js`](src/utils/timeUtils.js)).
2. **Turnos de acceso libre** — [`FreeAccessScreen.js`](src/screens/FreeAccessScreen.js)
   - Calendario para elegir la fecha y detección de franjas libres sin clase.
   - Reservas con fecha concreta (`date: "YYYY-MM-DD"`), reserva de un puesto operativo y cancelación.
   - Control del aforo máximo en tiempo real (configurable por el administrador).
3. **Inventario** — [`InventoryScreen.js`](src/screens/InventoryScreen.js)
   - Listado con búsqueda y filtros; alta, baja y modificación.
   - Préstamos y devoluciones sincronizados con el stock; avisos de stock bajo.
   - Marcar/desmarcar componentes defectuosos.
   - Previsión de material por asignatura, indicando si el stock actual lo cubre.
4. **Puestos de trabajo** — [`WorkstationsScreen.js`](src/screens/WorkstationsScreen.js)
   - Mapa por bancadas y lista con estados.
   - Asignación de puestos a turnos docentes o reservas.
   - Notificación de incidencias y partes de reparación.

### Requisitos técnicos

- **React Native + Expo** con interfaz adaptada a Android e iOS (`SafeAreaView`, `useSafeAreaInsets`, `KeyboardAvoidingView`).
- **Componentes funcionales y hooks**: `useState`, `useEffect`, `useContext`, `useMemo`, `createContext`.
- **Navegación** con React Navigation (stack + bottom tabs con badges dinámicos).
- **Listas** con `FlatList` (`keyExtractor` único) y `.map()` con `key` única.
- **Persistencia local** con AsyncStorage centralizada en [`LabContext.js`](src/context/LabContext.js).

---

## 👤 Autor

**Nasratullah Jabarkhil** — 4º curso, Desarrollo Multiplataforma (UCJC), diciembre 2026.
