import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  INITIAL_USERS,
  INITIAL_SHIFTS,
  INITIAL_RESERVATIONS,
  INITIAL_INVENTORY,
  INITIAL_LOANS,
  INITIAL_SUBJECT_MATERIALS,
  INITIAL_WORKSTATIONS,
  INITIAL_INCIDENTS,
  INITIAL_MAX_CAPACITY,
} from '../data/seedData';
import {
  parseTimeToMinutes,
  findOverlappingShift,
  doTimeRangesOverlap,
  toISODate,
  getWeekdayName,
  isWeekend,
  formatShortDate,
  reservationMatchesDate,
} from '../utils/timeUtils';

const STORAGE_KEYS = {
  USERS: '@lab_users_v1',
  CURRENT_USER: '@lab_current_user_v1',
  SHIFTS: '@lab_shifts_v1',
  RESERVATIONS: '@lab_reservations_v1',
  INVENTORY: '@lab_inventory_v1',
  LOANS: '@lab_loans_v1',
  SUBJECT_MATERIALS: '@lab_subject_materials_v1',
  WORKSTATIONS: '@lab_workstations_v1',
  INCIDENTS: '@lab_incidents_v1',
  MAX_CAPACITY: '@lab_max_capacity_v1',
};

const LabContext = createContext(null);

export function LabProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  // Estados de los 4 módulos (se usarán en los siguientes pasos)
  const [shifts, setShifts] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [maxCapacity, setMaxCapacity] = useState(INITIAL_MAX_CAPACITY);
  const [inventory, setInventory] = useState([]);
  const [loans, setLoans] = useState([]);
  const [subjectMaterials, setSubjectMaterials] = useState([]);
  const [workstations, setWorkstations] = useState([]);
  const [incidents, setIncidents] = useState([]);

  // Cargar datos de AsyncStorage al iniciar la app (o inicializar con seedData)
  useEffect(() => {
    const loadData = async () => {
      try {
        const loadOrSeed = async (key, fallback) => {
          const saved = await AsyncStorage.getItem(key);
          if (saved !== null) {
            return JSON.parse(saved);
          }
          await AsyncStorage.setItem(key, JSON.stringify(fallback));
          return fallback;
        };

        const [
          loadedUsers,
          loadedCurrentUser,
          loadedShifts,
          loadedReservations,
          loadedCapacity,
          loadedInventory,
          loadedLoans,
          loadedSubjectMaterials,
          loadedWorkstations,
          loadedIncidents,
        ] = await Promise.all([
          loadOrSeed(STORAGE_KEYS.USERS, INITIAL_USERS),
          AsyncStorage.getItem(STORAGE_KEYS.CURRENT_USER),
          loadOrSeed(STORAGE_KEYS.SHIFTS, INITIAL_SHIFTS),
          loadOrSeed(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS),
          loadOrSeed(STORAGE_KEYS.MAX_CAPACITY, INITIAL_MAX_CAPACITY),
          loadOrSeed(STORAGE_KEYS.INVENTORY, INITIAL_INVENTORY),
          loadOrSeed(STORAGE_KEYS.LOANS, INITIAL_LOANS),
          loadOrSeed(STORAGE_KEYS.SUBJECT_MATERIALS, INITIAL_SUBJECT_MATERIALS),
          loadOrSeed(STORAGE_KEYS.WORKSTATIONS, INITIAL_WORKSTATIONS),
          loadOrSeed(STORAGE_KEYS.INCIDENTS, INITIAL_INCIDENTS),
        ]);

        setUsers(loadedUsers);
        if (loadedCurrentUser) {
          setCurrentUser(JSON.parse(loadedCurrentUser));
        }
        setShifts(loadedShifts);
        setReservations(loadedReservations);
        setMaxCapacity(loadedCapacity);
        setInventory(loadedInventory);
        setLoans(loadedLoans);
        setSubjectMaterials(loadedSubjectMaterials);
        setWorkstations(loadedWorkstations);
        setIncidents(loadedIncidents);
      } catch (err) {
        console.error('Error cargando AsyncStorage:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Helpers para persistir y actualizar estado a la vez
  const persistState = async (key, setter, newValue) => {
    setter(newValue);
    try {
      await AsyncStorage.setItem(key, JSON.stringify(newValue));
    } catch (err) {
      console.error(`Error guardando ${key}:`, err);
    }
  };

  // --- AUTENTICACIÓN ---
  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const found = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Correo o contraseña incorrectos.' };
    }
    setCurrentUser(found);
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(found));
    return { ok: true, user: found };
  };

  const register = async ({ name, email, password, role }) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim() || !normalizedEmail || !password.trim()) {
      return { ok: false, error: 'Completa todos los campos obligatorios.' };
    }
    const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return { ok: false, error: 'Ya existe una cuenta registrada con ese correo.' };
    }

    const newUser = {
      id: `u-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role || 'alumno',
    };

    const updatedUsers = [...users, newUser];
    await persistState(STORAGE_KEYS.USERS, setUsers, updatedUsers);
    setCurrentUser(newUser);
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));
    return { ok: true, user: newUser };
  };

  const logout = async () => {
    setCurrentUser(null);
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  };

  const resetDemoData = async () => {
    await Promise.all([
      persistState(STORAGE_KEYS.USERS, setUsers, INITIAL_USERS),
      persistState(STORAGE_KEYS.SHIFTS, setShifts, INITIAL_SHIFTS),
      persistState(STORAGE_KEYS.RESERVATIONS, setReservations, INITIAL_RESERVATIONS),
      persistState(STORAGE_KEYS.MAX_CAPACITY, setMaxCapacity, INITIAL_MAX_CAPACITY),
      persistState(STORAGE_KEYS.INVENTORY, setInventory, INITIAL_INVENTORY),
      persistState(STORAGE_KEYS.LOANS, setLoans, INITIAL_LOANS),
      persistState(STORAGE_KEYS.SUBJECT_MATERIALS, setSubjectMaterials, INITIAL_SUBJECT_MATERIALS),
      persistState(STORAGE_KEYS.WORKSTATIONS, setWorkstations, INITIAL_WORKSTATIONS),
      persistState(STORAGE_KEYS.INCIDENTS, setIncidents, INITIAL_INCIDENTS),
    ]);
  };

  // Setters persistentes listos para los próximos pasos
  const saveShifts = (next) => persistState(STORAGE_KEYS.SHIFTS, setShifts, next);
  const saveReservations = (next) => persistState(STORAGE_KEYS.RESERVATIONS, setReservations, next);
  const saveMaxCapacity = (next) => persistState(STORAGE_KEYS.MAX_CAPACITY, setMaxCapacity, next);
  const saveInventory = (next) => persistState(STORAGE_KEYS.INVENTORY, setInventory, next);
  const saveLoans = (next) => persistState(STORAGE_KEYS.LOANS, setLoans, next);
  const saveSubjectMaterials = (next) =>
    persistState(STORAGE_KEYS.SUBJECT_MATERIALS, setSubjectMaterials, next);
  const saveWorkstations = (next) =>
    persistState(STORAGE_KEYS.WORKSTATIONS, setWorkstations, next);
  const saveIncidents = (next) => persistState(STORAGE_KEYS.INCIDENTS, setIncidents, next);

  // --- MÓDULO 1: TURNOS DE PROFESORES Y ASIGNATURAS ---
  const validateShiftPayload = (payload, excludeId = null) => {
    const { subject, professor, group, day, startTime, endTime } = payload;
    if (!subject?.trim() || !professor?.trim() || !group?.trim() || !day) {
      return { ok: false, error: 'Todos los campos del turno son obligatorios.' };
    }
    const startMin = parseTimeToMinutes(startTime);
    const endMin = parseTimeToMinutes(endTime);
    if (Number.isNaN(startMin) || Number.isNaN(endMin)) {
      return { ok: false, error: 'Formato de hora inválido. Usa HH:MM (ej. 09:00).' };
    }
    if (startMin >= endMin) {
      return { ok: false, error: 'La hora de fin debe ser posterior a la hora de inicio.' };
    }
    if (startMin < 8 * 60 || endMin > 21 * 60) {
      return { ok: false, error: 'El horario del laboratorio es de 08:00 a 21:00.' };
    }

    const conflict = findOverlappingShift(shifts, payload, excludeId);
    if (conflict) {
      return {
        ok: false,
        error: `Solapamiento detectado el ${conflict.day} (${conflict.startTime}-${conflict.endTime}) con "${conflict.subject}" (${conflict.group}).`,
      };
    }

    return { ok: true };
  };

  const addShift = async (payload) => {
    const check = validateShiftPayload(payload);
    if (!check.ok) return check;

    const newShift = {
      id: `sh-${Date.now()}`,
      subject: payload.subject.trim(),
      professor: payload.professor.trim(),
      group: payload.group.trim(),
      day: payload.day,
      startTime: payload.startTime.trim(),
      endTime: payload.endTime.trim(),
      assignedWorkstations: payload.assignedWorkstations || [],
    };

    await saveShifts([...shifts, newShift]);

    // Si había reservas de acceso libre que ahora chocan con este nuevo turno de clase, se cancelan
    const remainingReservations = reservations.filter(
      (r) =>
        !(
          r.day === newShift.day &&
          doTimeRangesOverlap(r.startTime, r.endTime, newShift.startTime, newShift.endTime)
        )
    );
    if (remainingReservations.length !== reservations.length) {
      await saveReservations(remainingReservations);
    }

    return { ok: true, shift: newShift };
  };

  const updateShift = async (shiftId, payload) => {
    const check = validateShiftPayload(payload, shiftId);
    if (!check.ok) return check;

    const updatedList = shifts.map((s) =>
      s.id === shiftId
        ? {
            ...s,
            subject: payload.subject.trim(),
            professor: payload.professor.trim(),
            group: payload.group.trim(),
            day: payload.day,
            startTime: payload.startTime.trim(),
            endTime: payload.endTime.trim(),
            assignedWorkstations: payload.assignedWorkstations ?? s.assignedWorkstations ?? [],
          }
        : s
    );
    await saveShifts(updatedList);

    const remainingReservations = reservations.filter(
      (r) =>
        !(
          r.day === payload.day &&
          doTimeRangesOverlap(r.startTime, r.endTime, payload.startTime, payload.endTime)
        )
    );
    if (remainingReservations.length !== reservations.length) {
      await saveReservations(remainingReservations);
    }

    return { ok: true };
  };

  const deleteShift = async (shiftId) => {
    const filtered = shifts.filter((s) => s.id !== shiftId);
    await saveShifts(filtered);
    return { ok: true };
  };

  // --- MÓDULO 2: TURNOS DE ACCESO LIBRE Y RESERVAS ---
  // `date` es la fecha elegida en el calendario ("YYYY-MM-DD"); el día de la semana
  // se deduce de ella para comprobar los turnos fijos de clase.
  const createReservation = async ({ date, day: dayParam, startTime, endTime, workstationId }) => {
    if (!currentUser) {
      return { ok: false, error: 'Debes iniciar sesión para reservar.' };
    }
    if (date) {
      if (isWeekend(date)) {
        return { ok: false, error: 'El laboratorio solo abre de lunes a viernes.' };
      }
      if (date < toISODate(new Date())) {
        return { ok: false, error: 'No se pueden hacer reservas en fechas pasadas.' };
      }
    }
    const day = date ? getWeekdayName(date) : dayParam;
    const matchesSlotDate = (r) => (date ? reservationMatchesDate(r, date) : r.day === day);

    // 1. Verificar que no haya clase docente en esa franja
    const classConflict = shifts.find(
      (s) => s.day === day && doTimeRangesOverlap(startTime, endTime, s.startTime, s.endTime)
    );
    if (classConflict) {
      return {
        ok: false,
        error: `Franja ocupada por la asignatura "${classConflict.subject}".`,
      };
    }

    // 2. Reservas existentes en esa franja
    const slotReservations = reservations.filter(
      (r) => matchesSlotDate(r) && doTimeRangesOverlap(startTime, endTime, r.startTime, r.endTime)
    );

    // 3. Evitar doble reserva del mismo usuario en la misma franja
    const alreadyBooked = slotReservations.some((r) => r.userId === currentUser.id);
    if (alreadyBooked) {
      return { ok: false, error: 'Ya tienes una plaza reservada en esta franja horaria.' };
    }

    // 4. Controlar el aforo máximo (limitado también por puestos operativos)
    const operativeWorkstations = workstations.filter((w) => w.status !== 'averiado');
    const effectiveLimit = Math.min(maxCapacity, operativeWorkstations.length);
    if (slotReservations.length >= effectiveLimit) {
      return { ok: false, error: 'Aforo máximo alcanzado en esta franja horaria.' };
    }

    // 5. Seleccionar puesto (el elegido o el primero disponible)
    let chosenWs = null;
    if (workstationId) {
      chosenWs = operativeWorkstations.find((w) => w.id === workstationId);
      if (!chosenWs) {
        return { ok: false, error: 'El puesto seleccionado no está operativo.' };
      }
      const wsTaken = slotReservations.some((r) => r.workstationId === workstationId);
      if (wsTaken) {
        return { ok: false, error: 'Ese puesto ya ha sido reservado en esta franja.' };
      }
    } else {
      chosenWs = operativeWorkstations.find(
        (w) => !slotReservations.some((r) => r.workstationId === w.id)
      );
    }

    const newReservation = {
      id: `res-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      date: date || null,
      day,
      startTime,
      endTime,
      workstationId: chosenWs ? chosenWs.id : null,
      createdAt: new Date().toISOString(),
    };

    const nextReservations = [...reservations, newReservation];
    await saveReservations(nextReservations);

    // Actualizar estado visual del puesto si estaba libre
    if (chosenWs) {
      const updatedWs = workstations.map((w) =>
        w.id === chosenWs.id && w.status === 'libre'
          ? {
              ...w,
              status: 'reservado',
              assignedTo: `Reserva: ${currentUser.name} (${day}${
                date ? ` ${formatShortDate(date)}` : ''
              } ${startTime}-${endTime})`,
            }
          : w
      );
      await saveWorkstations(updatedWs);
    }

    return { ok: true, reservation: newReservation };
  };

  const cancelReservation = async (reservationId) => {
    const target = reservations.find((r) => r.id === reservationId);
    if (!target) return { ok: false, error: 'Reserva no encontrada.' };

    const canCancel =
      currentUser?.role === 'admin' || target.userId === currentUser?.id;
    if (!canCancel) {
      return { ok: false, error: 'No tienes permiso para cancelar esta reserva.' };
    }

    const nextReservations = reservations.filter((r) => r.id !== reservationId);
    await saveReservations(nextReservations);

    // Si el puesto ya no tiene ninguna otra reserva activa y figuraba como 'reservado', liberarlo
    if (target.workstationId) {
      const stillReserved = nextReservations.some(
        (r) => r.workstationId === target.workstationId
      );
      if (!stillReserved) {
        const updatedWs = workstations.map((w) =>
          w.id === target.workstationId && w.status === 'reservado'
            ? { ...w, status: 'libre', assignedTo: null }
            : w
        );
        await saveWorkstations(updatedWs);
      }
    }

    return { ok: true };
  };

  const updateLabMaxCapacity = async (newLimit) => {
    const parsed = parseInt(newLimit, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 50) {
      return { ok: false, error: 'Introduce un aforo válido entre 1 y 50 plazas.' };
    }
    await saveMaxCapacity(parsed);
    return { ok: true };
  };

  // --- MÓDULO 3: INVENTARIO, PRÉSTAMOS Y MATERIAL POR ASIGNATURA ---
  const addInventoryItem = async (payload) => {
    const { name, category, quantity, minStock, status, location, defectiveCount } = payload;
    if (!name?.trim() || !category?.trim() || !location?.trim()) {
      return { ok: false, error: 'Nombre, categoría y ubicación son obligatorios.' };
    }
    const qty = parseInt(quantity, 10);
    const min = parseInt(minStock, 10);
    const def = parseInt(defectiveCount || 0, 10);
    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(min) || min < 0) {
      return { ok: false, error: 'Cantidad y stock mínimo deben ser números válidos (>= 0).' };
    }

    const newItem = {
      id: `inv-${Date.now()}`,
      name: name.trim(),
      category: category.trim(),
      quantity: qty,
      minStock: min,
      status: status || 'Disponible',
      defectiveCount: Number.isNaN(def) || def < 0 ? 0 : def,
      location: location.trim(),
    };

    await saveInventory([...inventory, newItem]);
    return { ok: true, item: newItem };
  };

  const updateInventoryItem = async (itemId, payload) => {
    const { name, category, quantity, minStock, status, location, defectiveCount } = payload;
    if (!name?.trim() || !category?.trim() || !location?.trim()) {
      return { ok: false, error: 'Nombre, categoría y ubicación son obligatorios.' };
    }
    const qty = parseInt(quantity, 10);
    const min = parseInt(minStock, 10);
    const def = parseInt(defectiveCount || 0, 10);
    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(min) || min < 0) {
      return { ok: false, error: 'Cantidad y stock mínimo deben ser números válidos (>= 0).' };
    }

    const updated = inventory.map((item) =>
      item.id === itemId
        ? {
            ...item,
            name: name.trim(),
            category: category.trim(),
            quantity: qty,
            minStock: min,
            status: status || item.status,
            defectiveCount: Number.isNaN(def) || def < 0 ? 0 : def,
            location: location.trim(),
          }
        : item
    );
    await saveInventory(updated);
    return { ok: true };
  };

  const deleteInventoryItem = async (itemId) => {
    await saveInventory(inventory.filter((i) => i.id !== itemId));
    return { ok: true };
  };

  const toggleDefectiveItem = async (itemId) => {
    const updated = inventory.map((item) => {
      if (item.id !== itemId) return item;
      const becomingDefective = item.status !== 'Defectuoso';
      return {
        ...item,
        status: becomingDefective ? 'Defectuoso' : 'Disponible',
        defectiveCount: becomingDefective
          ? Math.max(1, item.defectiveCount || 0)
          : 0,
      };
    });
    await saveInventory(updated);
    return { ok: true };
  };

  const createLoan = async ({ itemId, borrowerName, quantity }) => {
    const target = inventory.find((i) => i.id === itemId);
    if (!target) return { ok: false, error: 'Material no encontrado.' };
    if (target.status === 'Defectuoso') {
      return { ok: false, error: 'No se puede prestar un componente marcado como defectuoso.' };
    }

    const qty = parseInt(quantity, 10);
    if (Number.isNaN(qty) || qty < 1) {
      return { ok: false, error: 'La cantidad del préstamo debe ser al menos 1.' };
    }
    if (qty > target.quantity) {
      return {
        ok: false,
        error: `Stock insuficiente. Solo quedan ${target.quantity} unidades disponibles.`,
      };
    }

    const finalBorrower = borrowerName?.trim() || currentUser?.name || 'Usuario';
    const today = new Date().toISOString().slice(0, 10);

    const newLoan = {
      id: `loan-${Date.now()}`,
      itemId: target.id,
      itemName: target.name,
      userId: currentUser?.id || 'u-custom',
      userName: finalBorrower,
      quantity: qty,
      loanDate: today,
      returned: false,
      returnDate: null,
    };

    const updatedInventory = inventory.map((i) =>
      i.id === target.id ? { ...i, quantity: i.quantity - qty } : i
    );

    await Promise.all([
      saveLoans([newLoan, ...loans]),
      saveInventory(updatedInventory),
    ]);
    return { ok: true, loan: newLoan };
  };

  const returnLoan = async (loanId) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan || loan.returned) {
      return { ok: false, error: 'Este préstamo ya fue devuelto.' };
    }

    const today = new Date().toISOString().slice(0, 10);
    const updatedLoans = loans.map((l) =>
      l.id === loanId ? { ...l, returned: true, returnDate: today } : l
    );
    const updatedInventory = inventory.map((i) =>
      i.id === loan.itemId ? { ...i, quantity: i.quantity + loan.quantity } : i
    );

    await Promise.all([saveLoans(updatedLoans), saveInventory(updatedInventory)]);
    return { ok: true };
  };

  const upsertSubjectRequirement = async ({ subject, professor, itemId, requiredQty }) => {
    if (!subject?.trim() || !itemId) {
      return { ok: false, error: 'Selecciona asignatura y material.' };
    }
    const qty = parseInt(requiredQty, 10);
    if (Number.isNaN(qty) || qty < 1) {
      return { ok: false, error: 'Indica una cantidad necesaria mayor que 0.' };
    }
    const invItem = inventory.find((i) => i.id === itemId);
    if (!invItem) return { ok: false, error: 'Material inválido.' };

    const cleanSubject = subject.trim();
    const existingGroup = subjectMaterials.find(
      (sm) => sm.subject.toLowerCase() === cleanSubject.toLowerCase()
    );

    let nextList;
    if (existingGroup) {
      const hasItem = existingGroup.requirements.some((r) => r.itemId === itemId);
      const updatedReqs = hasItem
        ? existingGroup.requirements.map((r) =>
            r.itemId === itemId ? { ...r, requiredQty: qty, itemName: invItem.name } : r
          )
        : [
            ...existingGroup.requirements,
            { itemId, itemName: invItem.name, requiredQty: qty },
          ];

      nextList = subjectMaterials.map((sm) =>
        sm.id === existingGroup.id
          ? {
              ...sm,
              professor: professor?.trim() || sm.professor,
              requirements: updatedReqs,
            }
          : sm
      );
    } else {
      nextList = [
        ...subjectMaterials,
        {
          id: `sm-${Date.now()}`,
          subject: cleanSubject,
          professor: professor?.trim() || currentUser?.name || 'Profesor',
          requirements: [{ itemId, itemName: invItem.name, requiredQty: qty }],
        },
      ];
    }

    await saveSubjectMaterials(nextList);
    return { ok: true };
  };

  const removeSubjectRequirement = async (subjectGroupId, itemId) => {
    const nextList = subjectMaterials
      .map((sm) =>
        sm.id === subjectGroupId
          ? { ...sm, requirements: sm.requirements.filter((r) => r.itemId !== itemId) }
          : sm
      )
      .filter((sm) => sm.requirements.length > 0);

    await saveSubjectMaterials(nextList);
    return { ok: true };
  };

  // --- MÓDULO 4: PUESTOS DE TRABAJO, ASIGNACIONES E INCIDENCIAS ---
  const assignWorkstation = async ({ workstationId, mode, refId, customNote }) => {
    const targetWs = workstations.find((w) => w.id === workstationId);
    if (!targetWs) return { ok: false, error: 'Puesto no encontrado.' };

    // mode: 'libre' | 'shift' | 'reservation' | 'ocupado'
    if (mode === 'libre') {
      const updatedWs = workstations.map((w) =>
        w.id === workstationId ? { ...w, status: 'libre', assignedTo: null } : w
      );
      await saveWorkstations(updatedWs);
      return { ok: true };
    }

    if (targetWs.status === 'averiado') {
      return {
        ok: false,
        error: 'Este puesto está averiado. Resuelve su parte de reparación antes de asignarlo.',
      };
    }

    if (mode === 'shift') {
      const shift = shifts.find((s) => s.id === refId);
      if (!shift) return { ok: false, error: 'Selecciona un turno docente válido.' };

      const updatedWs = workstations.map((w) =>
        w.id === workstationId
          ? {
              ...w,
              status: 'ocupado',
              assignedTo: `Turno: ${shift.subject} (${shift.day} ${shift.startTime}-${shift.endTime})`,
            }
          : w
      );
      const updatedShifts = shifts.map((s) => {
        if (s.id !== shift.id) return s;
        const prev = s.assignedWorkstations || [];
        return prev.includes(workstationId)
          ? s
          : { ...s, assignedWorkstations: [...prev, workstationId] };
      });

      await Promise.all([saveWorkstations(updatedWs), saveShifts(updatedShifts)]);
      return { ok: true };
    }

    if (mode === 'reservation') {
      const resv = reservations.find((r) => r.id === refId);
      if (!resv) return { ok: false, error: 'Selecciona una reserva activa válida.' };

      const updatedWs = workstations.map((w) =>
        w.id === workstationId
          ? {
              ...w,
              status: 'reservado',
              assignedTo: `Reserva: ${resv.userName} (${resv.day}${
                resv.date ? ` ${formatShortDate(resv.date)}` : ''
              } ${resv.startTime}-${resv.endTime})`,
            }
          : w
      );
      const updatedResv = reservations.map((r) =>
        r.id === resv.id ? { ...r, workstationId } : r
      );

      await Promise.all([saveWorkstations(updatedWs), saveReservations(updatedResv)]);
      return { ok: true };
    }

    // Ocupación manual / uso inmediato en laboratorio
    const updatedWs = workstations.map((w) =>
      w.id === workstationId
        ? {
            ...w,
            status: 'ocupado',
            assignedTo: customNote?.trim() || `En uso por ${currentUser?.name || 'usuario'}`,
          }
        : w
    );
    await saveWorkstations(updatedWs);
    return { ok: true };
  };

  const reportIncident = async ({ workstationId, title, description, severity }) => {
    if (!workstationId || !title?.trim() || !description?.trim()) {
      return {
        ok: false,
        error: 'Indica el puesto, un título breve y la descripción de la avería.',
      };
    }

    const ws = workstations.find((w) => w.id === workstationId);
    if (!ws) return { ok: false, error: 'Puesto no válido.' };

    const today = new Date().toISOString().slice(0, 10);
    const newIncident = {
      id: `inc-${Date.now()}`,
      workstationId: ws.id,
      workstationName: ws.name,
      reportedBy: currentUser?.name || 'Usuario',
      reporterRole: currentUser?.role || 'alumno',
      title: title.trim(),
      description: description.trim(),
      severity: severity || 'Media',
      status: 'Abierta', // Abierta | En reparación | Resuelta
      repairTicket: null,
      createdAt: today,
    };

    const updatedWs = workstations.map((w) =>
      w.id === ws.id
        ? { ...w, status: 'averiado', assignedTo: `Avería: ${title.trim()}` }
        : w
    );

    await Promise.all([
      saveIncidents([newIncident, ...incidents]),
      saveWorkstations(updatedWs),
    ]);

    return { ok: true, incident: newIncident };
  };

  const openRepairTicket = async ({ incidentId, technician, notes }) => {
    if (!technician?.trim() || !notes?.trim()) {
      return {
        ok: false,
        error: 'Indica el técnico responsable y el diagnóstico inicial del parte.',
      };
    }

    const seq = String(incidents.length + 1).padStart(3, '0');
    const today = new Date().toISOString().slice(0, 10);

    const updatedIncidents = incidents.map((inc) =>
      inc.id === incidentId
        ? {
            ...inc,
            status: 'En reparación',
            repairTicket: {
              ticketCode: inc.repairTicket?.ticketCode || `REP-2026-${seq}`,
              technician: technician.trim(),
              notes: notes.trim(),
              openedAt: today,
            },
          }
        : inc
    );

    await saveIncidents(updatedIncidents);
    return { ok: true };
  };

  const resolveIncident = async (incidentId, resolutionNotes = '') => {
    const target = incidents.find((inc) => inc.id === incidentId);
    if (!target) return { ok: false, error: 'Incidencia no encontrada.' };

    const today = new Date().toISOString().slice(0, 10);
    const updatedIncidents = incidents.map((inc) =>
      inc.id === incidentId
        ? {
            ...inc,
            status: 'Resuelta',
            repairTicket: {
              ticketCode: inc.repairTicket?.ticketCode || `REP-2026-OK`,
              technician:
                inc.repairTicket?.technician || currentUser?.name || 'Servicio Técnico',
              notes:
                resolutionNotes.trim() ||
                inc.repairTicket?.notes ||
                'Equipo reparado y verificado.',
              openedAt: inc.repairTicket?.openedAt || today,
              closedAt: today,
            },
          }
        : inc
    );

    // Si no quedan otras incidencias abiertas para ese mismo puesto, pasa a 'libre'
    const otherOpenForWs = updatedIncidents.some(
      (inc) => inc.workstationId === target.workstationId && inc.status !== 'Resuelta'
    );

    const updatedWs = workstations.map((w) =>
      w.id === target.workstationId && !otherOpenForWs
        ? { ...w, status: 'libre', assignedTo: null }
        : w
    );

    await Promise.all([saveIncidents(updatedIncidents), saveWorkstations(updatedWs)]);
    return { ok: true };
  };

  const value = {
    isLoading,
    users,
    currentUser,
    login,
    register,
    logout,
    resetDemoData,
    shifts,
    saveShifts,
    addShift,
    updateShift,
    deleteShift,
    reservations,
    saveReservations,
    createReservation,
    cancelReservation,
    maxCapacity,
    saveMaxCapacity,
    updateLabMaxCapacity,
    inventory,
    saveInventory,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    toggleDefectiveItem,
    loans,
    saveLoans,
    createLoan,
    returnLoan,
    subjectMaterials,
    saveSubjectMaterials,
    upsertSubjectRequirement,
    removeSubjectRequirement,
    workstations,
    saveWorkstations,
    assignWorkstation,
    incidents,
    saveIncidents,
    reportIncident,
    openRepairTicket,
    resolveIncident,
  };

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab() {
  const context = useContext(LabContext);
  if (!context) {
    throw new Error('useLab debe utilizarse dentro de un LabProvider');
  }
  return context;
}

