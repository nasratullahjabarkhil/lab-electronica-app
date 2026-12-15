export const DAYS_OF_WEEK = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

// Franjas estándar del laboratorio (09:00 a 19:00 en bloques de 2h)
export const STANDARD_SLOTS = [
  { id: 'slot-1', startTime: '09:00', endTime: '11:00', label: '09:00 - 11:00' },
  { id: 'slot-2', startTime: '11:00', endTime: '13:00', label: '11:00 - 13:00' },
  { id: 'slot-3', startTime: '13:00', endTime: '15:00', label: '13:00 - 15:00' },
  { id: 'slot-4', startTime: '15:00', endTime: '17:00', label: '15:00 - 17:00' },
  { id: 'slot-5', startTime: '17:00', endTime: '19:00', label: '17:00 - 19:00' },
];

export const INITIAL_MAX_CAPACITY = 12;

export const INITIAL_USERS = [
  {
    id: 'u-admin',
    name: 'Carlos Méndez (Técnico)',
    email: 'admin@ucjc.edu',
    password: '1234',
    role: 'admin',
  },
  {
    id: 'u-prof-1',
    name: 'Dra. Elena Gómez',
    email: 'profesor@ucjc.edu',
    password: '1234',
    role: 'profesor',
  },
  {
    id: 'u-alum-1',
    name: 'Lucía Fernández',
    email: 'alumno@ucjc.edu',
    password: '1234',
    role: 'alumno',
  },
];

export const INITIAL_SHIFTS = [
  {
    id: 'sh-1',
    subject: 'Electrónica Digital',
    professor: 'Dra. Elena Gómez',
    group: '2º Ing. Informática A',
    day: 'Lunes',
    startTime: '09:00',
    endTime: '11:00',
    assignedWorkstations: ['ws-1', 'ws-2', 'ws-3', 'ws-4', 'ws-5', 'ws-6'],
  },
  {
    id: 'sh-2',
    subject: 'Sistemas Empotrados',
    professor: 'Dr. Marcos Ruiz',
    group: '3º Robótica',
    day: 'Martes',
    startTime: '11:00',
    endTime: '13:00',
    assignedWorkstations: ['ws-1', 'ws-2', 'ws-3', 'ws-4'],
  },
  {
    id: 'sh-3',
    subject: 'Instrumentación Electrónica',
    professor: 'Dra. Elena Gómez',
    group: '4º Telecomunicaciones',
    day: 'Jueves',
    startTime: '15:00',
    endTime: '17:00',
    assignedWorkstations: ['ws-7', 'ws-8', 'ws-9', 'ws-10'],
  },
];

export const INITIAL_RESERVATIONS = [
  {
    id: 'res-1',
    userId: 'u-alum-1',
    userName: 'Lucía Fernández',
    date: '2026-12-14',
    day: 'Lunes',
    startTime: '11:00',
    endTime: '13:00',
    workstationId: 'ws-3',
    createdAt: '2026-12-01T10:00:00Z',
  },
];

export const INITIAL_INVENTORY = [
  {
    id: 'inv-1',
    name: 'Osciloscopio Digital Rigol DS1054Z',
    category: 'Instrumentación',
    quantity: 10,
    minStock: 4,
    status: 'Disponible', // Disponible | Defectuoso | Bajo mantenimiento
    defectiveCount: 1,
    location: 'Armario A - Estante 1',
  },
  {
    id: 'inv-2',
    name: 'Placa Arduino Uno R3',
    category: 'Microcontroladores',
    quantity: 3,
    minStock: 8,
    status: 'Disponible',
    defectiveCount: 0,
    location: 'Cajonera B - Cajón 2',
  },
  {
    id: 'inv-3',
    name: 'Multímetro Digital Fluke 115',
    category: 'Instrumentación',
    quantity: 14,
    minStock: 6,
    status: 'Disponible',
    defectiveCount: 0,
    location: 'Armario A - Estante 2',
  },
  {
    id: 'inv-4',
    name: 'ESP32 DevKit V1 WiFi/BT',
    category: 'Microcontroladores',
    quantity: 18,
    minStock: 10,
    status: 'Disponible',
    defectiveCount: 2,
    location: 'Cajonera B - Cajón 4',
  },
  {
    id: 'inv-5',
    name: 'Protoboard 830 puntos',
    category: 'Componentes',
    quantity: 2,
    minStock: 10,
    status: 'Disponible',
    defectiveCount: 0,
    location: 'Cajonera C - Cajón 1',
  },
  {
    id: 'inv-6',
    name: 'Fuente de Alimentación DC Regulable',
    category: 'Potencia',
    quantity: 8,
    minStock: 5,
    status: 'Defectuoso',
    defectiveCount: 2,
    location: 'Bancada Norte',
  },
];

export const INITIAL_LOANS = [
  {
    id: 'loan-1',
    itemId: 'inv-2',
    itemName: 'Placa Arduino Uno R3',
    userId: 'u-alum-1',
    userName: 'Lucía Fernández',
    quantity: 1,
    loanDate: '2026-12-01',
    returned: false,
    returnDate: null,
  },
];

export const INITIAL_SUBJECT_MATERIALS = [
  {
    id: 'sm-1',
    subject: 'Electrónica Digital',
    professor: 'Dra. Elena Gómez',
    requirements: [
      { itemId: 'inv-5', itemName: 'Protoboard 830 puntos', requiredQty: 15 },
      { itemId: 'inv-3', itemName: 'Multímetro Digital Fluke 115', requiredQty: 10 },
    ],
  },
  {
    id: 'sm-2',
    subject: 'Sistemas Empotrados',
    professor: 'Dr. Marcos Ruiz',
    requirements: [
      { itemId: 'inv-2', itemName: 'Placa Arduino Uno R3', requiredQty: 12 },
      { itemId: 'inv-4', itemName: 'ESP32 DevKit V1 WiFi/BT', requiredQty: 12 },
    ],
  },
];

export const INITIAL_WORKSTATIONS = Array.from({ length: 12 }, (_, i) => {
  const num = i + 1;
  let status = 'libre'; // libre | ocupado | reservado | averiado
  let assignedTo = null;
  if (num === 1 || num === 2) {
    status = 'ocupado';
    assignedTo = 'Turno: Electrónica Digital';
  } else if (num === 3) {
    status = 'reservado';
    assignedTo = 'Reserva: Lucía Fernández (Lunes 14/12/2026 11:00-13:00)';
  } else if (num === 11) {
    status = 'averiado';
    assignedTo = 'Fuente de alimentación sin tensión';
  }
  return {
    id: `ws-${num}`,
    number: num,
    name: `Puesto ${num < 10 ? `0${num}` : num}`,
    zone: num <= 6 ? 'Bancada Norte' : 'Bancada Sur',
    equipment: 'Osciloscopio + Fuente DC + Multímetro + PC',
    status,
    assignedTo,
  };
});

export const INITIAL_INCIDENTS = [
  {
    id: 'inc-1',
    workstationId: 'ws-11',
    workstationName: 'Puesto 11',
    reportedBy: 'Dra. Elena Gómez',
    reporterRole: 'profesor',
    title: 'Fuente DC no enciende',
    description: 'Al accionar el interruptor principal no muestra voltaje en el display.',
    severity: 'Alta',
    status: 'En reparación', // Abierta | En reparación | Resuelta
    repairTicket: {
      ticketCode: 'REP-2026-001',
      technician: 'Carlos Méndez (Técnico)',
      notes: 'Fusible de entrada fundido. Pendiente recambio 2A.',
      openedAt: '2026-12-01',
    },
    createdAt: '2026-12-01',
  },
];

