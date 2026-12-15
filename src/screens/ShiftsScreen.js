import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLab } from '../context/LabContext';
import { COLORS, ROLES } from '../constants/theme';
import { DAYS_OF_WEEK, STANDARD_SLOTS } from '../data/seedData';
import {
  parseTimeToMinutes,
  getNextLabDate,
  getWeekdayName,
  formatLongDate,
} from '../utils/timeUtils';
import CalendarPicker from '../components/CalendarPicker';

export default function ShiftsScreen() {
  const { currentUser, shifts, addShift, updateShift, deleteShift } = useLab();

  const canManage =
    currentUser?.role === ROLES.ADMIN || currentUser?.role === ROLES.PROFESOR;

  // Modos de vista: 'day' (calendario: se elige una fecha) | 'week' (lista semanal completa)
  const [viewMode, setViewMode] = useState('day');
  // Fecha elegida en el calendario ("YYYY-MM-DD"). Los turnos fijos se repiten cada
  // semana, así que se muestran los del día de la semana correspondiente a esa fecha.
  const [selectedDate, setSelectedDate] = useState(() => getNextLabDate());
  const selectedDay = getWeekdayName(selectedDate);

  // Estado del modal crear/editar
  const [modalVisible, setModalVisible] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [subject, setSubject] = useState('');
  const [professor, setProfessor] = useState('');
  const [group, setGroup] = useState('');
  const [day, setDay] = useState('Lunes');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [formError, setFormError] = useState('');

  // Confirmación de borrado en UI (compatible Android, iOS y Web)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const sortedShifts = useMemo(() => {
    const dayIndex = (d) => DAYS_OF_WEEK.indexOf(d);
    return [...shifts].sort((a, b) => {
      const diffDay = dayIndex(a.day) - dayIndex(b.day);
      if (diffDay !== 0) return diffDay;
      return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
    });
  }, [shifts]);

  const displayedShifts = useMemo(() => {
    if (viewMode === 'week') return sortedShifts;
    return sortedShifts.filter((s) => s.day === selectedDay);
  }, [sortedShifts, viewMode, selectedDay]);

  const openCreateModal = () => {
    setEditingShift(null);
    setSubject('');
    setProfessor(currentUser?.role === ROLES.PROFESOR ? currentUser.name : '');
    setGroup('');
    setDay(viewMode === 'day' ? selectedDay : 'Lunes');
    setStartTime('09:00');
    setEndTime('11:00');
    setFormError('');
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingShift(item);
    setSubject(item.subject);
    setProfessor(item.professor);
    setGroup(item.group);
    setDay(item.day);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setFormError('');
    setModalVisible(true);
  };

  const handleSave = async () => {
    setFormError('');
    const payload = { subject, professor, group, day, startTime, endTime };
    const result = editingShift
      ? await updateShift(editingShift.id, payload)
      : await addShift(payload);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setModalVisible(false);
  };

  const handleConfirmDelete = async (id) => {
    await deleteShift(id);
    setConfirmDeleteId(null);
  };

  const applyQuickSlot = (slot) => {
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setFormError('');
  };

  const renderShiftItem = ({ item }) => {
    const isConfirming = confirmDeleteId === item.id;
    const workstationsCount = item.assignedWorkstations?.length || 0;

    return (
      <View style={styles.shiftCard}>
        <View style={styles.cardHeader}>
          <View style={styles.timePill}>
            <Ionicons name="time-outline" size={14} color={COLORS.primaryDark} />
            <Text style={styles.timePillText}>
              {viewMode === 'week' ? `${item.day} · ` : ''}
              {item.startTime} - {item.endTime}
            </Text>
          </View>
          <View style={styles.groupBadge}>
            <Text style={styles.groupBadgeText}>{item.group}</Text>
          </View>
        </View>

        <Text style={styles.subjectTitle}>{item.subject}</Text>

        <View style={styles.metaRow}>
          <Ionicons name="person-outline" size={15} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>{item.professor}</Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="desktop-outline" size={15} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>
            {workstationsCount > 0
              ? `${workstationsCount} puestos asignados`
              : 'Uso general de aula / sin puestos fijos'}
          </Text>
        </View>

        {canManage ? (
          isConfirming ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>¿Eliminar este turno fijo?</Text>
              <View style={styles.confirmButtons}>
                <TouchableOpacity
                  style={styles.cancelSmallBtn}
                  onPress={() => setConfirmDeleteId(null)}
                >
                  <Text style={styles.cancelSmallText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteSmallBtn}
                  onPress={() => handleConfirmDelete(item.id)}
                >
                  <Text style={styles.deleteSmallText}>Sí, eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => openEditModal(item)}
              >
                <Ionicons name="create-outline" size={17} color={COLORS.primary} />
                <Text style={styles.actionEditText}>Editar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.actionDeleteBtn]}
                onPress={() => setConfirmDeleteId(item.id)}
              >
                <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
                <Text style={styles.actionDeleteText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          )
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Barra superior: Selector Calendario Diario vs Lista Semanal */}
      <View style={styles.topControls}>
        <View style={styles.segmentedControl}>
          <TouchableOpacity
            style={[styles.segmentBtn, viewMode === 'day' && styles.segmentBtnActive]}
            onPress={() => setViewMode('day')}
          >
            <Ionicons
              name="today-outline"
              size={16}
              color={viewMode === 'day' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[styles.segmentText, viewMode === 'day' && styles.segmentTextActive]}
            >
              Calendario
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segmentBtn, viewMode === 'week' && styles.segmentBtnActive]}
            onPress={() => setViewMode('week')}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={viewMode === 'week' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[styles.segmentText, viewMode === 'week' && styles.segmentTextActive]}
            >
              Lista semanal ({shifts.length})
            </Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'day' ? (
          <CalendarPicker
            value={selectedDate}
            onChange={setSelectedDate}
            getMarkerCount={(iso) =>
              shifts.filter((s) => s.day === getWeekdayName(iso)).length
            }
          />
        ) : null}

        {!canManage ? (
          <View style={styles.readOnlyInfo}>
            <Ionicons name="information-circle-outline" size={16} color={COLORS.info} />
            <Text style={styles.readOnlyText}>
              Modo consulta (Alumno). Para reservar horas libres ve a "Acceso Libre".
            </Text>
          </View>
        ) : null}
      </View>

      {/* Listado renderizado con FlatList y keyExtractor único */}
      <FlatList
        data={displayedShifts}
        keyExtractor={(item) => item.id}
        renderItem={renderShiftItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-clear-outline" size={42} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>Sin turnos docentes programados</Text>
            <Text style={styles.emptySub}>
              {viewMode === 'day'
                ? `El ${formatLongDate(selectedDate)} el laboratorio está libre de clases fijas.`
                : 'No hay turnos registrados en toda la semana.'}
            </Text>
          </View>
        }
      />

      {canManage ? (
        <TouchableOpacity style={styles.fab} onPress={openCreateModal}>
          <Ionicons name="add" size={24} color="#FFFFFF" />
          <Text style={styles.fabText}>Nuevo turno</Text>
        </TouchableOpacity>
      ) : null}

      {/* Modal Crear / Editar Turno */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingShift ? 'Editar turno fijo' : 'Nuevo turno fijo'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {formError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Asignatura *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Electrónica Analógica"
                placeholderTextColor={COLORS.textMuted}
                value={subject}
                onChangeText={setSubject}
              />

              <Text style={styles.label}>Profesor responsable *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Dra. Elena Gómez"
                placeholderTextColor={COLORS.textMuted}
                value={professor}
                onChangeText={setProfessor}
              />

              <Text style={styles.label}>Grupo / Curso *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. 2º Ing. Informática B"
                placeholderTextColor={COLORS.textMuted}
                value={group}
                onChangeText={setGroup}
              />

              <Text style={styles.label}>Día de la semana *</Text>
              <View style={styles.chipsWrap}>
                {DAYS_OF_WEEK.map((d) => {
                  const selected = day === d;
                  return (
                    <TouchableOpacity
                      key={d}
                      style={[styles.formChip, selected && styles.formChipActive]}
                      onPress={() => setDay(d)}
                    >
                      <Text
                        style={[styles.formChipText, selected && styles.formChipTextActive]}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Franjas habituales (toque rápido)</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickSlotsRow}
              >
                {STANDARD_SLOTS.map((slot) => {
                  const active =
                    startTime === slot.startTime && endTime === slot.endTime;
                  return (
                    <TouchableOpacity
                      key={slot.id}
                      style={[styles.slotChip, active && styles.slotChipActive]}
                      onPress={() => applyQuickSlot(slot)}
                    >
                      <Text
                        style={[styles.slotChipText, active && styles.slotChipTextActive]}
                      >
                        {slot.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.timeInputsRow}>
                <View style={styles.timeCol}>
                  <Text style={styles.label}>Hora inicio (HH:MM)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="09:00"
                    placeholderTextColor={COLORS.textMuted}
                    value={startTime}
                    onChangeText={setStartTime}
                  />
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.label}>Hora fin (HH:MM)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="11:00"
                    placeholderTextColor={COLORS.textMuted}
                    value={endTime}
                    onChangeText={setEndTime}
                  />
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>
                    {editingShift ? 'Guardar cambios' : 'Crear turno'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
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
  topControls: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  readOnlyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 10,
    gap: 6,
  },
  readOnlyText: {
    fontSize: 12,
    color: COLORS.info,
    flex: 1,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingBottom: 95,
  },
  shiftCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 5,
  },
  timePillText: {
    color: COLORS.primaryDark,
    fontWeight: '700',
    fontSize: 12,
  },
  groupBadge: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  groupBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  subjectTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  actionEditText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionDeleteBtn: {
    backgroundColor: COLORS.dangerLight,
  },
  actionDeleteText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  confirmBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
    flex: 1,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelSmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  cancelSmallText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  deleteSmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
  },
  deleteSmallText: {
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
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    height: 50,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  fabText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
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
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 10,
    marginBottom: 6,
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
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  formChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  formChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  formChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  formChipTextActive: {
    color: '#FFFFFF',
  },
  quickSlotsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  slotChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  slotChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  slotChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  slotChipTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  timeInputsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeCol: {
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    marginBottom: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

