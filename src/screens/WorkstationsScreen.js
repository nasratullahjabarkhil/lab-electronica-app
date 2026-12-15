import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLab } from '../context/LabContext';
import { COLORS, ROLES } from '../constants/theme';
import { formatShortDate } from '../utils/timeUtils';

const STATUS_META = {
  libre: {
    label: 'Libre',
    bg: COLORS.successLight,
    text: COLORS.success,
    border: '#86EFAC',
    icon: 'checkmark-circle-outline',
  },
  ocupado: {
    label: 'Ocupado',
    bg: COLORS.primaryLight,
    text: COLORS.primaryDark,
    border: '#93C5FD',
    icon: 'person-outline',
  },
  reservado: {
    label: 'Reservado',
    bg: COLORS.warningLight,
    text: COLORS.warning,
    border: '#FCD34D',
    icon: 'bookmark-outline',
  },
  averiado: {
    label: 'Averiado',
    bg: COLORS.dangerLight,
    text: COLORS.danger,
    border: '#FCA5A5',
    icon: 'warning-outline',
  },
};

export default function WorkstationsScreen() {
  const {
    currentUser,
    workstations,
    assignWorkstation,
    shifts,
    reservations,
    incidents,
    reportIncident,
    openRepairTicket,
    resolveIncident,
  } = useLab();

  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const canManageAssign =
    currentUser?.role === ROLES.ADMIN || currentUser?.role === ROLES.PROFESOR;

  // Sub-pestañas: 'map' (Mapa de puestos) | 'list' (Lista de puestos) | 'incidents' (Incidencias y Partes)
  const [section, setSection] = useState('map');
  const [statusFilter, setStatusFilter] = useState('todos');

  // Puesto seleccionado para ver detalle / asignar / reportar
  const [selectedWs, setSelectedWs] = useState(null);
  const [assignMode, setAssignMode] = useState('shift'); // shift | reservation | ocupado | libre
  const [selectedRefId, setSelectedRefId] = useState('');
  const [customAssignNote, setCustomAssignNote] = useState('');
  const [assignError, setAssignError] = useState('');

  // Modal de notificación de incidencia
  const [incidentModalWs, setIncidentModalWs] = useState(null);
  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incSeverity, setIncSeverity] = useState('Media');
  const [incError, setIncError] = useState('');

  // Modal de apertura de parte de reparación
  const [ticketModalIncident, setTicketModalIncident] = useState(null);
  const [techName, setTechName] = useState('');
  const [techNotes, setTechNotes] = useState('');
  const [ticketError, setTicketError] = useState('');

  const counts = useMemo(() => {
    const base = { libre: 0, ocupado: 0, reservado: 0, averiado: 0 };
    workstations.forEach((w) => {
      if (base[w.status] !== undefined) base[w.status] += 1;
    });
    return base;
  }, [workstations]);

  const filteredWorkstations = useMemo(() => {
    if (statusFilter === 'todos') return workstations;
    return workstations.filter((w) => w.status === statusFilter);
  }, [workstations, statusFilter]);

  const northBench = useMemo(
    () => filteredWorkstations.filter((w) => w.zone === 'Bancada Norte'),
    [filteredWorkstations]
  );
  const southBench = useMemo(
    () => filteredWorkstations.filter((w) => w.zone === 'Bancada Sur'),
    [filteredWorkstations]
  );

  const openCountIncidents = useMemo(
    () => incidents.filter((i) => i.status !== 'Resuelta').length,
    [incidents]
  );

  // --- Handlers detalle / asignación de puesto ---
  const openWsDetail = (ws) => {
    setSelectedWs(ws);
    setAssignError('');
    setCustomAssignNote('');
    if (shifts.length > 0) {
      setAssignMode('shift');
      setSelectedRefId(shifts[0].id);
    } else if (reservations.length > 0) {
      setAssignMode('reservation');
      setSelectedRefId(reservations[0].id);
    } else {
      setAssignMode('ocupado');
      setSelectedRefId('');
    }
  };

  const handleApplyAssignment = async (forcedMode = null) => {
    if (!selectedWs) return;
    setAssignError('');
    const modeToUse = forcedMode || assignMode;
    const res = await assignWorkstation({
      workstationId: selectedWs.id,
      mode: modeToUse,
      refId: selectedRefId,
      customNote: customAssignNote,
    });
    if (!res.ok) {
      setAssignError(res.error);
      return;
    }
    setSelectedWs(null);
  };

  // --- Handlers Incidencias y Partes ---
  const startReportFromWs = (ws) => {
    setSelectedWs(null);
    setIncidentModalWs(ws || workstations[0]);
    setIncTitle('');
    setIncDesc('');
    setIncSeverity('Media');
    setIncError('');
  };

  const handleCreateIncident = async () => {
    setIncError('');
    const res = await reportIncident({
      workstationId: incidentModalWs?.id,
      title: incTitle,
      description: incDesc,
      severity: incSeverity,
    });
    if (!res.ok) {
      setIncError(res.error);
      return;
    }
    setIncidentModalWs(null);
    setSection('incidents');
  };

  const openTicketModal = (inc) => {
    setTicketModalIncident(inc);
    setTechName(
      inc.repairTicket?.technician ||
        (isAdmin ? currentUser?.name : 'Servicio Técnico Lab')
    );
    setTechNotes(inc.repairTicket?.notes || '');
    setTicketError('');
  };

  const handleSaveTicket = async () => {
    if (!ticketModalIncident) return;
    setTicketError('');
    const res = await openRepairTicket({
      incidentId: ticketModalIncident.id,
      technician: techName,
      notes: techNotes,
    });
    if (!res.ok) {
      setTicketError(res.error);
      return;
    }
    setTicketModalIncident(null);
  };

  // --- Renderizado de tarjeta en Mapa Visual ---
  const renderBenchGrid = (title, items) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.benchSection}>
        <View style={styles.benchHeader}>
          <Ionicons name="hardware-chip-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.benchTitle}>{title}</Text>
        </View>
        <View style={styles.mapGrid}>
          {items.map((ws) => {
            const meta = STATUS_META[ws.status] || STATUS_META.libre;
            return (
              <TouchableOpacity
                key={ws.id}
                style={[
                  styles.mapTile,
                  { backgroundColor: meta.bg, borderColor: meta.border },
                ]}
                onPress={() => openWsDetail(ws)}
              >
                <View style={styles.mapTileTop}>
                  <Text style={[styles.mapTileNumber, { color: meta.text }]}>
                    {ws.name}
                  </Text>
                  <Ionicons name={meta.icon} size={16} color={meta.text} />
                </View>
                <Text style={[styles.mapTileStatus, { color: meta.text }]}>
                  {meta.label}
                </Text>
                <Text style={styles.mapTileNote} numberOfLines={2}>
                  {ws.assignedTo || 'Disponible'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  // --- Renderizado en Vista Lista ---
  const renderListItem = ({ item }) => {
    const meta = STATUS_META[item.status] || STATUS_META.libre;
    return (
      <TouchableOpacity style={styles.listCard} onPress={() => openWsDetail(item)}>
        <View style={styles.listCardHeader}>
          <View>
            <Text style={styles.listTitle}>{item.name}</Text>
            <Text style={styles.listZone}>{item.zone}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
            <Ionicons name={meta.icon} size={14} color={meta.text} />
            <Text style={[styles.statusBadgeText, { color: meta.text }]}>
              {meta.label}
            </Text>
          </View>
        </View>

        <Text style={styles.equipText}>{item.equipment}</Text>
        {item.assignedTo ? (
          <Text style={styles.assignedInfo}>{item.assignedTo}</Text>
        ) : null}

        <View style={styles.listCardFooter}>
          <Text style={styles.tapHint}>Pulsa para gestionar asignación o incidencia</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </View>
      </TouchableOpacity>
    );
  };

  // --- Renderizado de Incidencias y Partes de Reparación ---
  const renderIncidentCard = ({ item }) => {
    const isResolved = item.status === 'Resuelta';
    const isInRepair = item.status === 'En reparación';

    return (
      <View style={styles.listCard}>
        <View style={styles.listCardHeader}>
          <View style={styles.wsPill}>
            <Ionicons name="desktop-outline" size={13} color={COLORS.primaryDark} />
            <Text style={styles.wsPillText}>{item.workstationName}</Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isResolved
                  ? COLORS.successLight
                  : isInRepair
                  ? COLORS.warningLight
                  : COLORS.dangerLight,
              },
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color: isResolved
                    ? COLORS.success
                    : isInRepair
                    ? COLORS.warning
                    : COLORS.danger,
                },
              ]}
            >
              {item.status} · Gravedad {item.severity}
            </Text>
          </View>
        </View>

        <Text style={styles.listTitle}>{item.title}</Text>
        <Text style={styles.equipText}>{item.description}</Text>
        <Text style={styles.metaSmall}>
          Notificada por {item.reportedBy} · Fecha: {item.createdAt}
        </Text>

        {/* Bloque del Parte de Incidente / Reparación */}
        {item.repairTicket ? (
          <View style={styles.ticketBox}>
            <View style={styles.ticketHeader}>
              <Ionicons name="construct-outline" size={15} color={COLORS.primaryDark} />
              <Text style={styles.ticketCode}>
                Parte de reparación: {item.repairTicket.ticketCode}
              </Text>
            </View>
            <Text style={styles.ticketMeta}>
              Técnico: {item.repairTicket.technician} · Abierto:{' '}
              {item.repairTicket.openedAt}
              {item.repairTicket.closedAt
                ? ` · Cerrado: ${item.repairTicket.closedAt}`
                : ''}
            </Text>
            <Text style={styles.ticketNotes}>{item.repairTicket.notes}</Text>
          </View>
        ) : null}

        {!isResolved && canManageAssign ? (
          <View style={styles.incidentActions}>
            <TouchableOpacity
              style={styles.openTicketBtn}
              onPress={() => openTicketModal(item)}
            >
              <Ionicons name="document-text-outline" size={15} color={COLORS.primary} />
              <Text style={styles.openTicketText}>
                {item.repairTicket ? 'Editar parte' : 'Abrir parte reparación'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resolveBtn}
              onPress={() => resolveIncident(item.id)}
            >
              <Ionicons name="checkmark-done-outline" size={16} color="#FFFFFF" />
              <Text style={styles.resolveBtnText}>Equipo reparado</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Cabecera con leyenda de estados y selector de sección */}
      <View style={styles.topPanel}>
        <View style={styles.summaryStrip}>
          {(['libre', 'ocupado', 'reservado', 'averiado']).map((st) => {
            const meta = STATUS_META[st];
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                style={[
                  styles.summaryChip,
                  { backgroundColor: meta.bg },
                  active && { borderWidth: 1.5, borderColor: meta.text },
                ]}
                onPress={() => setStatusFilter(active ? 'todos' : st)}
              >
                <Text style={[styles.summaryCount, { color: meta.text }]}>
                  {counts[st]}
                </Text>
                <Text style={[styles.summaryLabel, { color: meta.text }]}>
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segBtn, section === 'map' && styles.segBtnActive]}
            onPress={() => setSection('map')}
          >
            <Text style={[styles.segText, section === 'map' && styles.segTextActive]}>
              Mapa visual
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segBtn, section === 'list' && styles.segBtnActive]}
            onPress={() => setSection('list')}
          >
            <Text style={[styles.segText, section === 'list' && styles.segTextActive]}>
              Lista ({filteredWorkstations.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segBtn, section === 'incidents' && styles.segBtnActive]}
            onPress={() => setSection('incidents')}
          >
            <Text
              style={[styles.segText, section === 'incidents' && styles.segTextActive]}
            >
              Partes ({openCountIncidents})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Vista Mapa / Lista / Incidencias */}
      {section === 'map' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {renderBenchGrid('Bancada Norte (Puestos 01 - 06)', northBench)}
          {renderBenchGrid('Bancada Sur (Puestos 07 - 12)', southBench)}
          <Text style={styles.mapFooterHint}>
            Toca cualquier puesto del mapa para asignarlo a un turno/reserva o notificar
            una avería.
          </Text>
        </ScrollView>
      ) : section === 'list' ? (
        <FlatList
          data={filteredWorkstations}
          keyExtractor={(item) => item.id}
          renderItem={renderListItem}
          contentContainerStyle={styles.scrollContent}
        />
      ) : (
        <FlatList
          data={incidents}
          keyExtractor={(item) => item.id}
          renderItem={renderIncidentCard}
          contentContainerStyle={styles.scrollContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons
                name="checkmark-done-circle-outline"
                size={42}
                color={COLORS.success}
              />
              <Text style={styles.emptyTitle}>Sin partes de incidencia</Text>
              <Text style={styles.emptySub}>
                Todos los puestos de trabajo funcionan con normalidad.
              </Text>
            </View>
          }
        />
      )}

      {/* Botón flotante para notificar incidencia desde cualquier vista */}
      <TouchableOpacity
        style={styles.fabDanger}
        onPress={() => startReportFromWs(workstations[0])}
      >
        <Ionicons name="megaphone-outline" size={20} color="#FFFFFF" />
        <Text style={styles.fabText}>Notificar incidencia</Text>
      </TouchableOpacity>

      {/* Modal Detalle de Puesto y Asignación a Turno/Reserva */}
      <Modal visible={Boolean(selectedWs)} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            {selectedWs ? (
              <ScrollView keyboardShouldPersistTaps="handled">
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>
                      {selectedWs.name} · {selectedWs.zone}
                    </Text>
                    <Text style={styles.modalSub}>{selectedWs.equipment}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedWs(null)}>
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.currentStatusBox}>
                  <Text style={styles.currentStatusLabel}>
                    Estado actual:{' '}
                    <Text style={{ fontWeight: '800' }}>
                      {STATUS_META[selectedWs.status]?.label}
                    </Text>
                  </Text>
                  <Text style={styles.currentStatusNote}>
                    {selectedWs.assignedTo || 'Sin asignación activa'}
                  </Text>
                </View>

                {assignError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                    <Text style={styles.errorText}>{assignError}</Text>
                  </View>
                ) : null}

                {canManageAssign && selectedWs.status !== 'averiado' ? (
                  <>
                    <Text style={styles.sectionLabel}>
                      Asignar puesto a turno o reserva:
                    </Text>
                    <View style={styles.chipsWrap}>
                      {[
                        { id: 'shift', label: 'A turno docente' },
                        { id: 'reservation', label: 'A reserva alumno' },
                        { id: 'ocupado', label: 'Ocupación directa' },
                      ].map((m) => {
                        const active = assignMode === m.id;
                        return (
                          <TouchableOpacity
                            key={m.id}
                            style={[styles.formChip, active && styles.formChipActive]}
                            onPress={() => {
                              setAssignMode(m.id);
                              if (m.id === 'shift' && shifts[0]) {
                                setSelectedRefId(shifts[0].id);
                              } else if (m.id === 'reservation' && reservations[0]) {
                                setSelectedRefId(reservations[0].id);
                              }
                            }}
                          >
                            <Text
                              style={[
                                styles.formChipText,
                                active && styles.formChipTextActive,
                              ]}
                            >
                              {m.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {assignMode === 'shift' ? (
                      <View style={styles.selectorList}>
                        {shifts.length === 0 ? (
                          <Text style={styles.emptySmall}>No hay turnos creados.</Text>
                        ) : (
                          shifts.map((s) => {
                            const chosen = selectedRefId === s.id;
                            return (
                              <TouchableOpacity
                                key={s.id}
                                style={[
                                  styles.selectorOption,
                                  chosen && styles.selectorOptionChosen,
                                ]}
                                onPress={() => setSelectedRefId(s.id)}
                              >
                                <Text style={styles.selectorOptionTitle}>
                                  {s.subject} ({s.group})
                                </Text>
                                <Text style={styles.selectorOptionSub}>
                                  {s.day} · {s.startTime}-{s.endTime}
                                </Text>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    ) : null}

                    {assignMode === 'reservation' ? (
                      <View style={styles.selectorList}>
                        {reservations.length === 0 ? (
                          <Text style={styles.emptySmall}>
                            No hay reservas activas de alumnos.
                          </Text>
                        ) : (
                          reservations.map((r) => {
                            const chosen = selectedRefId === r.id;
                            return (
                              <TouchableOpacity
                                key={r.id}
                                style={[
                                  styles.selectorOption,
                                  chosen && styles.selectorOptionChosen,
                                ]}
                                onPress={() => setSelectedRefId(r.id)}
                              >
                                <Text style={styles.selectorOptionTitle}>
                                  {r.userName}
                                </Text>
                                <Text style={styles.selectorOptionSub}>
                                  {r.day}
                                  {r.date ? ` ${formatShortDate(r.date)}` : ''} ·{' '}
                                  {r.startTime}-{r.endTime}
                                </Text>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    ) : null}

                    {assignMode === 'ocupado' ? (
                      <TextInput
                        style={styles.input}
                        placeholder="Motivo o usuario ocupando el puesto..."
                        placeholderTextColor={COLORS.textMuted}
                        value={customAssignNote}
                        onChangeText={setCustomAssignNote}
                      />
                    ) : null}

                    <View style={styles.assignButtonsRow}>
                      <TouchableOpacity
                        style={styles.saveBtn}
                        onPress={() => handleApplyAssignment()}
                      >
                        <Text style={styles.saveBtnText}>Aplicar asignación</Text>
                      </TouchableOpacity>

                      {selectedWs.status !== 'libre' ? (
                        <TouchableOpacity
                          style={styles.freeUpBtn}
                          onPress={() => handleApplyAssignment('libre')}
                        >
                          <Text style={styles.freeUpBtnText}>Marcar Libre</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </>
                ) : null}

                <TouchableOpacity
                  style={styles.reportFromWsBtn}
                  onPress={() => startReportFromWs(selectedWs)}
                >
                  <Ionicons name="warning-outline" size={18} color={COLORS.danger} />
                  <Text style={styles.reportFromWsText}>
                    Notificar incidencia / avería en {selectedWs.name}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Notificación de Incidencia */}
      <Modal visible={Boolean(incidentModalWs)} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notificar incidencia en puesto</Text>
              <TouchableOpacity onPress={() => setIncidentModalWs(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {incError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{incError}</Text>
                </View>
              ) : null}

              <Text style={styles.sectionLabel}>Puesto afectado *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.wsHorizontal}
              >
                {workstations.map((w) => {
                  const active = incidentModalWs?.id === w.id;
                  return (
                    <TouchableOpacity
                      key={w.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setIncidentModalWs(w)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          active && styles.formChipTextActive,
                        ]}
                      >
                        {w.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.sectionLabel}>Equipo o fallo detectado *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Sonda del canal 1 rota en osciloscopio"
                placeholderTextColor={COLORS.textMuted}
                value={incTitle}
                onChangeText={setIncTitle}
              />

              <Text style={styles.sectionLabel}>Descripción detallada *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                multiline
                placeholder="Explica qué ocurre para facilitar la reparación..."
                placeholderTextColor={COLORS.textMuted}
                value={incDesc}
                onChangeText={setIncDesc}
              />

              <Text style={styles.sectionLabel}>Gravedad</Text>
              <View style={styles.chipsWrap}>
                {['Baja', 'Media', 'Alta'].map((sev) => {
                  const active = incSeverity === sev;
                  return (
                    <TouchableOpacity
                      key={sev}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setIncSeverity(sev)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          active && styles.formChipTextActive,
                        ]}
                      >
                        {sev}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.assignButtonsRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setIncidentModalWs(null)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: COLORS.danger }]}
                  onPress={handleCreateIncident}
                >
                  <Text style={styles.saveBtnText}>Registrar incidencia</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Apertura / Edición de Parte de Reparación */}
      <Modal visible={Boolean(ticketModalIncident)} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Parte de incidente para reparación</Text>
              <TouchableOpacity onPress={() => setTicketModalIncident(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {ticketModalIncident ? (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.modalSub}>
                  {ticketModalIncident.workstationName} · {ticketModalIncident.title}
                </Text>

                {ticketError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                    <Text style={styles.errorText}>{ticketError}</Text>
                  </View>
                ) : null}

                <Text style={styles.sectionLabel}>Técnico asignado *</Text>
                <TextInput
                  style={styles.input}
                  value={techName}
                  onChangeText={setTechName}
                  placeholder="Nombre del responsable de reparación"
                />

                <Text style={styles.sectionLabel}>
                  Diagnóstico y tareas de reparación *
                </Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  multiline
                  value={techNotes}
                  onChangeText={setTechNotes}
                  placeholder="Piezas requeridas, pruebas realizadas..."
                />

                <View style={styles.assignButtonsRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setTicketModalIncident(null)}
                  >
                    <Text style={styles.cancelBtnText}>Cerrar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleSaveTicket}>
                    <Text style={styles.saveBtnText}>Guardar parte</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topPanel: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  summaryChip: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  summaryCount: {
    fontSize: 16,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 95,
  },
  benchSection: {
    marginBottom: 18,
  },
  benchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  benchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  mapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  mapTile: {
    width: '48%',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
    minHeight: 95,
    justifyContent: 'space-between',
  },
  mapTileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mapTileNumber: {
    fontSize: 15,
    fontWeight: '800',
  },
  mapTileStatus: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  mapTileNote: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  mapFooterHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  listCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  listZone: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  equipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  assignedInfo: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 6,
  },
  listCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tapHint: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
  },
  wsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  wsPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  metaSmall: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  ticketBox: {
    marginTop: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ticketCode: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  ticketMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  ticketNotes: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 4,
  },
  incidentActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  openTicketBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    height: 38,
    borderRadius: 9,
  },
  openTicketText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  resolveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.success,
    height: 38,
    borderRadius: 9,
  },
  resolveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  fabDanger: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 24,
    elevation: 4,
  },
  fabText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 8,
  },
  currentStatusBox: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  currentStatusLabel: {
    fontSize: 13,
    color: COLORS.text,
  },
  currentStatusNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    gap: 8,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    flex: 1,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 10,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  wsHorizontal: {
    gap: 7,
    paddingVertical: 2,
  },
  formChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  formChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  formChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  formChipTextActive: {
    color: '#FFFFFF',
  },
  selectorList: {
    marginTop: 10,
    gap: 6,
  },
  selectorOption: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  selectorOptionChosen: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  selectorOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  selectorOptionSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptySmall: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: COLORS.text,
    marginTop: 6,
  },
  textArea: {
    height: 82,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  assignButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  freeUpBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeUpBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.success,
  },
  reportFromWsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerLight,
    height: 44,
    borderRadius: 10,
    marginTop: 14,
    marginBottom: 6,
  },
  reportFromWsText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
});

