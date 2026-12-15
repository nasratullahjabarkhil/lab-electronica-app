import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  MONTH_NAMES,
  toISODate,
  parseISODate,
  isWeekend,
  getWeekdayName,
  getNextLabDate,
} from '../utils/timeUtils';

const WEEK_HEADER = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/**
 * Selector de fecha con calendario mensual (100% JavaScript, sin librerías nativas,
 * funciona en Expo Go, Android, iOS y Web).
 *
 * Props:
 *  - value: fecha seleccionada en formato "YYYY-MM-DD"
 *  - onChange(iso): se llama al elegir un día
 *  - minDate: (opcional) "YYYY-MM-DD"; los días anteriores quedan deshabilitados
 *  - getMarkerCount(iso): (opcional) número a mostrar como punto bajo el día
 *  - markerColor: (opcional) color del punto indicador
 */
export default function CalendarPicker({
  value,
  onChange,
  minDate,
  getMarkerCount,
  markerColor = COLORS.primary,
}) {
  const [open, setOpen] = useState(false);
  // Mes que se está mostrando en el calendario (primer día del mes)
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const d = parseISODate(value);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const todayIso = toISODate(new Date());

  const isDisabled = (iso) => isWeekend(iso) || (minDate ? iso < minDate : false);

  // Construye las celdas del mes (semana empezando en lunes)
  const cells = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // getDay(): 0 = domingo. Lo convertimos a 0 = lunes
    const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7;

    const list = [];
    for (let i = 0; i < leadingBlanks; i += 1) list.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      list.push(toISODate(new Date(year, month, d)));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [visibleMonth]);

  const openCalendar = () => {
    const d = parseISODate(value);
    setVisibleMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setOpen(true);
  };

  const changeMonth = (delta) => {
    setVisibleMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const selectDay = (iso) => {
    onChange(iso);
    setOpen(false);
  };

  // Salta al día laborable anterior / siguiente sin abrir el calendario
  const stepDay = (delta) => {
    const d = parseISODate(value);
    do {
      d.setDate(d.getDate() + delta);
    } while (isWeekend(toISODate(d)));
    const iso = toISODate(d);
    if (minDate && iso < minDate) return;
    onChange(iso);
  };

  const canGoBack = (() => {
    if (!minDate) return true;
    const d = parseISODate(value);
    do {
      d.setDate(d.getDate() - 1);
    } while (isWeekend(toISODate(d)));
    return toISODate(d) >= minDate;
  })();

  const selectedCount = getMarkerCount ? getMarkerCount(value) : 0;

  return (
    <>
      {/* Botón que muestra la fecha elegida y abre el calendario */}
      <View style={styles.triggerRow}>
        <TouchableOpacity
          style={[styles.arrowBtn, !canGoBack && styles.arrowBtnDisabled]}
          onPress={() => stepDay(-1)}
          disabled={!canGoBack}
          accessibilityLabel="Día anterior"
        >
          <Ionicons
            name="chevron-back"
            size={18}
            color={canGoBack ? COLORS.primary : COLORS.textMuted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.trigger}
          onPress={openCalendar}
          accessibilityLabel="Abrir calendario"
        >
          <View style={styles.triggerIcon}>
            <Ionicons name="calendar" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.triggerTextBox}>
            <Text style={styles.triggerLabel}>
              {getWeekdayName(value)}
              {value === todayIso ? ' · Hoy' : ''}
            </Text>
            <Text style={styles.triggerValue} numberOfLines={1}>
              {parseISODate(value).getDate()}{' '}
              {MONTH_NAMES[parseISODate(value).getMonth()].slice(0, 3)}.{' '}
              {parseISODate(value).getFullYear()}
            </Text>
          </View>
          {selectedCount > 0 ? (
            <View style={[styles.triggerCount, { backgroundColor: markerColor }]}>
              <Text style={styles.triggerCountText}>{selectedCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.arrowBtn}
          onPress={() => stepDay(1)}
          accessibilityLabel="Día siguiente"
        >
          <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Calendario mensual en un modal */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.monthHeader}>
              <TouchableOpacity style={styles.monthArrow} onPress={() => changeMonth(-1)}>
                <Ionicons name="chevron-back" size={20} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>
                {MONTH_NAMES[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
              </Text>
              <TouchableOpacity style={styles.monthArrow} onPress={() => changeMonth(1)}>
                <Ionicons name="chevron-forward" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekHeader}>
              {WEEK_HEADER.map((w, i) => (
                <Text
                  key={w + i}
                  style={[styles.weekHeaderText, i >= 5 && styles.weekendHeaderText]}
                >
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((iso, index) => {
                if (!iso) return <View key={`blank-${index}`} style={styles.cell} />;

                const disabled = isDisabled(iso);
                const selected = iso === value;
                const isToday = iso === todayIso;
                const count = !disabled && getMarkerCount ? getMarkerCount(iso) : 0;

                return (
                  <TouchableOpacity
                    key={iso}
                    style={styles.cell}
                    disabled={disabled}
                    onPress={() => selectDay(iso)}
                  >
                    <View
                      style={[
                        styles.dayCircle,
                        isToday && styles.todayCircle,
                        selected && styles.selectedCircle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          disabled && styles.dayTextDisabled,
                          selected && styles.dayTextSelected,
                        ]}
                      >
                        {parseISODate(iso).getDate()}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.marker,
                        count > 0 && { backgroundColor: selected ? COLORS.primaryDark : markerColor },
                      ]}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: markerColor }]} />
                <Text style={styles.legendText}>Con actividad</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.legendDisabled]} />
                <Text style={styles.legendText}>Cerrado / no disponible</Text>
              </View>
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.todayBtn}
                onPress={() => selectDay(getNextLabDate())}
              >
                <Ionicons name="today-outline" size={16} color={COLORS.primary} />
                <Text style={styles.todayBtnText}>Hoy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setOpen(false)}>
                <Text style={styles.closeBtnText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  triggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  arrowBtn: {
    width: 38,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtnDisabled: {
    opacity: 0.5,
  },
  trigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  triggerIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerTextBox: {
    flex: 1,
  },
  triggerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  triggerValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  triggerCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    textTransform: 'capitalize',
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekHeaderText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  weekendHeaderText: {
    color: COLORS.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  selectedCircle: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  dayTextDisabled: {
    color: COLORS.textMuted,
    opacity: 0.6,
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  marker: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
    backgroundColor: 'transparent',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendDisabled: {
    backgroundColor: COLORS.border,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  todayBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  todayBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  closeBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
