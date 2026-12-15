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
import { STANDARD_SLOTS } from '../data/seedData';
import {
  doTimeRangesOverlap,
  toISODate,
  getNextLabDate,
  getWeekdayName,
  formatLongDate,
  formatShortDate,
  reservationMatchesDate,
} from '../utils/timeUtils';
import CalendarPicker from '../components/CalendarPicker';

export default function FreeAccessScreen() {
  const {
    currentUser,
    shifts,
    reservations,
    createReservation,
    cancelReservation,
    maxCapacity,
    updateLabMaxCapacity,
    workstations,
  } = useLab();

  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isStudent = currentUser?.role === ROLES.ALUMNO;

  // Pestañas internas: 'slots' (franjas libres de una fecha) | 'myReservations' (reservas)
  const [activeTab, setActiveTab] = useState('slots');
  // Fecha elegida en el calendario ("YYYY-MM-DD"); no se puede reservar en el pasado
  const todayIso = toISODate(new Date());
  const [selectedDate, setSelectedDate] = useState(() => getNextLabDate());
  const selectedDay = getWeekdayName(selectedDate);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Modal de selección de puesto al reservar
  const [bookingSlot, setBookingSlot] = useState(null);
  const [selectedWsId, setSelectedWsId] = useState(null);
  const [bookingError, setBookingError] = useState('');

  // Modal de configuración de aforo máximo (Admin)
  const [capacityModal, setCapacityModal] = useState(false);
  const [capacityInput, setCapacityInput] = useState(String(maxCapacity));
  const [capacityError, setCapacityError] = useState('');

  // Puestos operativos (no averiados)
  const operativeWorkstations = useMemo(
    () => workstations.filter((w) => w.status !== 'averiado'),
    [workstations]
  );

  // Aforo efectivo real (menor entre el aforo configurado y los puestos sanos)
  const effectiveMaxCapacity = Math.min(maxCapacity, operativeWorkstations.length);

  // Calcula el estado de cada franja del día seleccionado
  const daySlotsData = useMemo(() => {
    const built = STANDARD_SLOTS.map((slot) => {
      const blockingShift = shifts.find(
        (s) =>
          s.day === selectedDay &&
          doTimeRangesOverlap(slot.startTime, slot.endTime, s.startTime, s.endTime)
      );

      const slotReservations = reservations.filter(
        (r) =>
          reservationMatchesDate(r, selectedDate) &&
          doTimeRangesOverlap(slot.startTime, slot.endTime, r.startTime, r.endTime)
      );

      const myReservation = slotReservations.find((r) => r.userId === currentUser?.id);
      const occupiedCount = slotReservations.length;
      const freeSpots = Math.max(0, effectiveMaxCapacity - occupiedCount);

      return {
        ...slot,
        day: selectedDay,
        date: selectedDate,
        blockingShift,
        slotReservations,
        myReservation,
        occupiedCount,
        freeSpots,
        isFull: freeSpots === 0,
      };
    });

    if (onlyAvailable) {
      return built.filter((item) => !item.blockingShift && !item.isFull);
    }
    return built;
  }, [
    selectedDay,
    selectedDate,
    shifts,
    reservations,
    currentUser,
    effectiveMaxCapacity,
    onlyAvailable,
  ]);

  const visibleReservations = useMemo(() => {
    const list = isAdmin
      ? reservations
      : reservations.filter((r) => r.userId === currentUser?.id);
    // Ordenadas por fecha y hora (las antiguas sin fecha van al final)
    return [...list].sort((a, b) =>
      `${a.date || '9999'}${a.startTime}`.localeCompare(`${b.date || '9999'}${b.startTime}`)
    );
  }, [reservations, isAdmin, currentUser]);

  // Puntos del calendario: reservas del usuario (o todas si es admin) en cada fecha
  const getReservationCount = (iso) =>
    visibleReservations.filter((r) => r.date === iso).length;

  const openBookingModal = (slotInfo) => {
    const takenIds = slotInfo.slotReservations.map((r) => r.workstationId);
    const firstFree = operativeWorkstations.find((w) => !takenIds.includes(w.id));
    setSelectedWsId(firstFree ? firstFree.id : null);
    setBookingError('');
    setBookingSlot(slotInfo);
  };

  const handleConfirmBooking = async () => {
    if (!bookingSlot) return;
    setBookingError('');
    const res = await createReservation({
      date: bookingSlot.date,
      day: bookingSlot.day,
      startTime: bookingSlot.startTime,
      endTime: bookingSlot.endTime,
      workstationId: selectedWsId,
    });
    if (!res.ok) {
      setBookingError(res.error);
      return;
    }
    setBookingSlot(null);
  };

  const handleSaveCapacity = async () => {
    setCapacityError('');
    const res = await updateLabMaxCapacity(capacityInput);
    if (!res.ok) {
      setCapacityError(res.error);
      return;
    }
    setCapacityModal(false);
  };

  const getWorkstationName = (wsId) => {
    const found = workstations.find((w) => w.id === wsId);
    return found ? found.name : 'Plaza general';
  };

  const renderSlotCard = ({ item }) => {
    if (item.blockingShift) {
      return (
        <View style={[styles.slotCard, styles.slotCardBlocked]}>
          <View style={styles.slotTopRow}>
            <View style={styles.timeTagBlocked}>
              <Ionicons name="lock-closed-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.timeTagBlockedText}>{item.label}</Text>
            </View>
            <View style={styles.statusChipClass}>
              <Text style={styles.statusChipClassText}>Ocupado por clase</Text>
            </View>
          </View>
          <Text style={styles.blockedTitle}>{item.blockingShift.subject}</Text>
          <Text style={styles.blockedSub}>
            {item.blockingShift.professor} · {item.blockingShift.group}
          </Text>
        </View>
      );
    }

    const ratio =
      effectiveMaxCapacity > 0
        ? Math.min(1, item.occupiedCount / effectiveMaxCapacity)
        : 1;

    return (
      <View style={styles.slotCard}>
        <View style={styles.slotTopRow}>
          <View style={styles.timeTagFree}>
            <Ionicons name="time-outline" size={14} color={COLORS.success} />
            <Text style={styles.timeTagFreeText}>{item.label}</Text>
          </View>

          {item.isFull ? (
            <View style={styles.statusChipFull}>
              <Text style={styles.statusChipFullText}>Aforo completo</Text>
            </View>
          ) : (
            <View style={styles.statusChipAvailable}>
              <Text style={styles.statusChipAvailableText}>
                {item.freeSpots} {item.freeSpots === 1 ? 'plaza libre' : 'plazas libres'}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.freeSlotTitle}>Turno de Acceso Libre</Text>

        {/* Barra de control de aforo */}
        <View style={styles.capacityHeader}>
          <Text style={styles.capacityLabel}>
            Ocupación: {item.occupiedCount} / {effectiveMaxCapacity} puestos
          </Text>
          <Text style={styles.capacityPercent}>{Math.round(ratio * 100)}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${ratio * 100}%`,
                backgroundColor: item.isFull
                  ? COLORS.danger
                  : ratio >= 0.75
                  ? COLORS.warning
                  : COLORS.success,
              },
            ]}
          />
        </View>

        {/* Estado de reserva del usuario actual */}
        {item.myReservation ? (
          <View style={styles.myResBanner}>
            <View style={styles.myResInfo}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
              <Text style={styles.myResText}>
                Tienes reserva ({getWorkstationName(item.myReservation.workstationId)})
              </Text>
            </View>
            <TouchableOpacity
              style={styles.cancelInlineBtn}
              onPress={() => cancelReservation(item.myReservation.id)}
            >
              <Text style={styles.cancelInlineText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        ) : isStudent || isAdmin ? (
          <TouchableOpacity
            style={[styles.reserveBtn, item.isFull && styles.reserveBtnDisabled]}
            disabled={item.isFull}
            onPress={() => openBookingModal(item)}
          >
            <Ionicons
              name={item.isFull ? 'close-circle-outline' : 'bookmark-outline'}
              size={17}
              color="#FFFFFF"
            />
            <Text style={styles.reserveBtnText}>
              {item.isFull ? 'Sin plazas disponibles' : 'Reservar plaza / puesto'}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.profNote}>
            Franja sin docencia disponible para reservas de alumnos.
          </Text>
        )}
      </View>
    );
  };

  const renderReservationItem = ({ item }) => (
    <View style={styles.resCard}>
      <View style={styles.resHeader}>
        <View style={styles.dayBadge}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.primaryDark} />
          <Text style={styles.dayBadgeText}>
            {item.date ? `${item.day} ${formatShortDate(item.date)}` : `Cada ${item.day}`} ·{' '}
            {item.startTime} - {item.endTime}
          </Text>
        </View>
        <View style={styles.wsBadge}>
          <Ionicons name="desktop-outline" size={13} color={COLORS.textSecondary} />
          <Text style={styles.wsBadgeText}>{getWorkstationName(item.workstationId)}</Text>
        </View>
      </View>

      <Text style={styles.resUserText}>Alumno: {item.userName}</Text>

      <TouchableOpacity
        style={styles.cancelResBtn}
        onPress={() => cancelReservation(item.id)}
      >
        <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
        <Text style={styles.cancelResText}>Cancelar reserva</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Cabecera de aforo + selector de vista */}
      <View style={styles.topPanel}>
        <View style={styles.aforoBanner}>
          <View style={styles.aforoLeft}>
            <Ionicons name="people-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={styles.aforoTitle}>
                Aforo máximo: {effectiveMaxCapacity} plazas
              </Text>
              <Text style={styles.aforoSub}>
                Configurado: {maxCapacity} · Puestos operativos: {operativeWorkstations.length}
              </Text>
            </View>
          </View>
          {isAdmin ? (
            <TouchableOpacity
              style={styles.editAforoBtn}
              onPress={() => {
                setCapacityInput(String(maxCapacity));
                setCapacityError('');
                setCapacityModal(true);
              }}
            >
              <Ionicons name="options-outline" size={16} color={COLORS.primary} />
              <Text style={styles.editAforoText}>Ajustar</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segBtn, activeTab === 'slots' && styles.segBtnActive]}
            onPress={() => setActiveTab('slots')}
          >
            <Text style={[styles.segText, activeTab === 'slots' && styles.segTextActive]}>
              Franjas del laboratorio
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, activeTab === 'myReservations' && styles.segBtnActive]}
            onPress={() => setActiveTab('myReservations')}
          >
            <Text
              style={[
                styles.segText,
                activeTab === 'myReservations' && styles.segTextActive,
              ]}
            >
              {isAdmin
                ? `Reservas (${visibleReservations.length})`
                : `Mis reservas (${visibleReservations.length})`}
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'slots' ? (
          <>
            <CalendarPicker
              value={selectedDate}
              onChange={setSelectedDate}
              minDate={todayIso}
              getMarkerCount={getReservationCount}
              markerColor={COLORS.success}
            />

            <TouchableOpacity
              style={styles.filterToggle}
              onPress={() => setOnlyAvailable(!onlyAvailable)}
            >
              <Ionicons
                name={onlyAvailable ? 'checkbox' : 'square-outline'}
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.filterToggleText}>
                Mostrar únicamente franjas libres con plazas disponibles
              </Text>
            </TouchableOpacity>
          </>
        ) : null}
      </View>

      {activeTab === 'slots' ? (
        <FlatList
          data={daySlotsData}
          keyExtractor={(item) => `${item.day}-${item.id}`}
          renderItem={renderSlotCard}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="time-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No hay franjas libres disponibles</Text>
              <Text style={styles.emptySub}>
                Elige otra fecha en el calendario o desmarca el filtro de disponibilidad.
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={visibleReservations}
          keyExtractor={(item) => item.id}
          renderItem={renderReservationItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="bookmark-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Sin reservas activas</Text>
              <Text style={styles.emptySub}>
                Selecciona una franja sin clase en la pestaña "Franjas del laboratorio" para
                reservar un puesto.
              </Text>
            </View>
          }
        />
      )}

      {/* Modal para elegir puesto de trabajo en la reserva */}
      <Modal visible={Boolean(bookingSlot)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reservar puesto de trabajo</Text>
              <TouchableOpacity onPress={() => setBookingSlot(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {bookingSlot ? (
              <ScrollView>
                <Text style={styles.modalSub}>
                  {formatLongDate(bookingSlot.date)} · {bookingSlot.label} (
                  {bookingSlot.freeSpots} plazas disponibles)
                </Text>

                {bookingError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                    <Text style={styles.errorText}>{bookingError}</Text>
                  </View>
                ) : null}

                <Text style={styles.sectionLabel}>Selecciona un puesto operativo:</Text>
                <View style={styles.wsGrid}>
                  {workstations.map((ws) => {
                    const isBroken = ws.status === 'averiado';
                    const isTakenInSlot = bookingSlot.slotReservations.some(
                      (r) => r.workstationId === ws.id
                    );
                    const disabled = isBroken || isTakenInSlot;
                    const selected = selectedWsId === ws.id;

                    return (
                      <TouchableOpacity
                        key={ws.id}
                        disabled={disabled}
                        style={[
                          styles.wsOption,
                          disabled && styles.wsOptionDisabled,
                          selected && styles.wsOptionSelected,
                        ]}
                        onPress={() => setSelectedWsId(ws.id)}
                      >
                        <Ionicons
                          name={
                            isBroken
                              ? 'construct-outline'
                              : isTakenInSlot
                              ? 'lock-closed-outline'
                              : 'desktop-outline'
                          }
                          size={18}
                          color={
                            selected
                              ? '#FFFFFF'
                              : disabled
                              ? COLORS.textMuted
                              : COLORS.primary
                          }
                        />
                        <Text
                          style={[
                            styles.wsOptionTitle,
                            disabled && styles.wsOptionTextDisabled,
                            selected && styles.wsOptionTextSelected,
                          ]}
                        >
                          {ws.name}
                        </Text>
                        <Text
                          style={[
                            styles.wsOptionSub,
                            selected && styles.wsOptionTextSelected,
                          ]}
                        >
                          {isBroken ? 'Averiado' : isTakenInSlot ? 'Ocupado' : 'Libre'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelModalBtn}
                    onPress={() => setBookingSlot(null)}
                  >
                    <Text style={styles.cancelModalText}>Volver</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.confirmModalBtn}
                    onPress={handleConfirmBooking}
                  >
                    <Text style={styles.confirmModalText}>Confirmar reserva</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal Admin: Ajustar aforo máximo */}
      <Modal visible={capacityModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Control de aforo máximo</Text>
              <TouchableOpacity onPress={() => setCapacityModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Define el límite máximo de alumnos simultáneos en turnos de acceso libre.
            </Text>

            {capacityError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.errorText}>{capacityError}</Text>
              </View>
            ) : null}

            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={capacityInput}
              onChangeText={setCapacityInput}
              placeholder="Ej. 12"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setCapacityModal(false)}
              >
                <Text style={styles.cancelModalText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmModalBtn}
                onPress={handleSaveCapacity}
              >
                <Text style={styles.confirmModalText}>Guardar aforo</Text>
              </TouchableOpacity>
            </View>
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  aforoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  aforoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  aforoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  aforoSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  editAforoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editAforoText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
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
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  filterToggleText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  slotCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotCardBlocked: {
    backgroundColor: '#F1F5F9',
    opacity: 0.9,
  },
  slotTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timeTagFree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timeTagFreeText: {
    color: COLORS.success,
    fontWeight: '700',
    fontSize: 12,
  },
  timeTagBlocked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timeTagBlockedText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 12,
  },
  statusChipAvailable: {
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusChipAvailableText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.info,
  },
  statusChipFull: {
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusChipFullText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  statusChipClass: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusChipClassText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.warning,
  },
  blockedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  blockedSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  freeSlotTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  capacityLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  capacityPercent: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.background,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  reserveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    height: 42,
    borderRadius: 10,
  },
  reserveBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  reserveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  myResBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 8,
  },
  myResInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  myResText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
    flex: 1,
  },
  cancelInlineBtn: {
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cancelInlineText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  profNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  resCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  dayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  wsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  resUserText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  cancelResBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerLight,
    height: 40,
    borderRadius: 10,
  },
  cancelResText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 13,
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
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 12,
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
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  wsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wsOption: {
    width: '31%',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  wsOptionDisabled: {
    opacity: 0.45,
    backgroundColor: '#E2E8F0',
  },
  wsOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  wsOptionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
  },
  wsOptionSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  wsOptionTextDisabled: {
    color: COLORS.textMuted,
  },
  wsOptionTextSelected: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    marginBottom: 6,
  },
  cancelModalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelModalText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  confirmModalBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmModalText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

