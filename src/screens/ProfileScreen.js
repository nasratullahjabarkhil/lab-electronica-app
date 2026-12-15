import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLab } from '../context/LabContext';
import { COLORS, ROLE_LABELS, ROLE_COLORS } from '../constants/theme';

export default function ProfileScreen() {
  const {
    currentUser,
    logout,
    resetDemoData,
    shifts,
    reservations,
    inventory,
    workstations,
    incidents,
  } = useLab();
  const [resetMessage, setResetMessage] = useState('');

  if (!currentUser) return null;

  const badge = ROLE_COLORS[currentUser.role] || ROLE_COLORS.alumno;

  const handleReset = async () => {
    await resetDemoData();
    setResetMessage('Datos iniciales restaurados correctamente.');
    setTimeout(() => setResetMessage(''), 3000);
  };

  const stats = [
    { id: 'st-1', label: 'Turnos fijos', value: shifts.length, icon: 'calendar-outline' },
    { id: 'st-2', label: 'Reservas activas', value: reservations.length, icon: 'time-outline' },
    { id: 'st-3', label: 'Equipos inventario', value: inventory.length, icon: 'cube-outline' },
    {
      id: 'st-4',
      label: 'Puestos operativos',
      value: workstations.filter((w) => w.status !== 'averiado').length,
      icon: 'desktop-outline',
    },
    {
      id: 'st-5',
      label: 'Incidencias abiertas',
      value: incidents.filter((inc) => inc.status !== 'Resuelta').length,
      icon: 'warning-outline',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{currentUser.name}</Text>
          <Text style={styles.userEmail}>{currentUser.email}</Text>
          <View style={[styles.roleBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.roleBadgeText, { color: badge.text }]}>
              Rol: {ROLE_LABELS[currentUser.role]}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Resumen del Laboratorio</Text>
      <View style={styles.statsGrid}>
        {stats.map((item) => (
          <View key={item.id} style={styles.statCard}>
            <Ionicons name={item.icon} size={22} color={COLORS.primary} />
            <Text style={styles.statValue}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Opciones de sesión y demostración</Text>
      {resetMessage ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <Text style={styles.successText}>{resetMessage}</Text>
        </View>
      ) : null}

      <TouchableOpacity style={styles.secondaryBtn} onPress={handleReset}>
        <Ionicons name="refresh-outline" size={20} color={COLORS.primary} />
        <Text style={styles.secondaryBtnText}>Restaurar datos de ejemplo (AsyncStorage)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 8,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 22,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    gap: 8,
  },
  successText: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: '600',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    height: 48,
    marginBottom: 12,
  },
  secondaryBtnText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderRadius: 12,
    height: 48,
  },
  logoutBtnText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 15,
  },
});

