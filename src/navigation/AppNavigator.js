import React from 'react';
import { ActivityIndicator, View, Text, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useLab } from '../context/LabContext';
import { COLORS, ROLE_LABELS, ROLE_COLORS } from '../constants/theme';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ShiftsScreen from '../screens/ShiftsScreen';
import FreeAccessScreen from '../screens/FreeAccessScreen';
import InventoryScreen from '../screens/InventoryScreen';
import WorkstationsScreen from '../screens/WorkstationsScreen';

const AuthStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { currentUser, inventory, incidents } = useLab();
  const insets = useSafeAreaInsets();

  const roleLabel = currentUser ? ROLE_LABELS[currentUser.role] : '';
  const roleColor = currentUser
    ? ROLE_COLORS[currentUser.role] || ROLE_COLORS.alumno
    : ROLE_COLORS.alumno;

  const lowStockCount = inventory.filter((i) => i.quantity <= i.minStock).length;
  const openIncidentsCount = incidents.filter((inc) => inc.status !== 'Resuelta').length;

  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: '800', color: COLORS.text, fontSize: 17 },
        headerRight: () => (
          <View style={[styles.headerRoleBadge, { backgroundColor: roleColor.bg }]}>
            <Text style={[styles.headerRoleText, { color: roleColor.text }]}>
              {roleLabel}
            </Text>
          </View>
        ),
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 56 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Turnos: 'calendar-outline',
            AccesoLibre: 'time-outline',
            Inventario: 'cube-outline',
            Puestos: 'desktop-outline',
            Perfil: 'person-circle-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Turnos"
        component={ShiftsScreen}
        options={{ title: 'Turnos Docentes', tabBarLabel: 'Turnos' }}
      />
      <Tab.Screen
        name="AccesoLibre"
        component={FreeAccessScreen}
        options={{ title: 'Acceso Libre' }}
      />
      <Tab.Screen
        name="Inventario"
        component={InventoryScreen}
        options={{
          title: 'Inventario',
          tabBarBadge: lowStockCount > 0 ? lowStockCount : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.warning, color: '#FFFFFF', fontSize: 10 },
        }}
      />
      <Tab.Screen
        name="Puestos"
        component={WorkstationsScreen}
        options={{
          title: 'Puestos de Trabajo',
          tabBarLabel: 'Puestos',
          tabBarBadge: openIncidentsCount > 0 ? openIncidentsCount : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.danger, color: '#FFFFFF', fontSize: 10 },
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={ProfileScreen}
        options={{ title: 'Mi Perfil', tabBarLabel: 'Perfil' }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isLoading, currentUser } = useLab();

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {currentUser ? (
        <MainTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  headerRoleBadge: {
    marginRight: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerRoleText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
