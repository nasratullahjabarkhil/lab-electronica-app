import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLab } from '../context/LabContext';
import { COLORS, ROLES } from '../constants/theme';

const CATEGORIES = ['Todas', 'Instrumentación', 'Microcontroladores', 'Componentes', 'Potencia'];
const ITEM_STATUSES = ['Disponible', 'Defectuoso', 'Bajo mantenimiento'];

export default function InventoryScreen() {
  const {
    currentUser,
    inventory,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    toggleDefectiveItem,
    loans,
    createLoan,
    returnLoan,
    subjectMaterials,
    upsertSubjectRequirement,
    removeSubjectRequirement,
    shifts,
  } = useLab();

  const canManage =
    currentUser?.role === ROLES.ADMIN || currentUser?.role === ROLES.PROFESOR;

  // Sub-pestañas: 'catalog' | 'loans' | 'subjects'
  const [section, setSection] = useState('catalog');

  // Filtros y búsqueda del catálogo
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [quickFilter, setQuickFilter] = useState('all'); // all | low | defective

  // Modal Alta / Edición de material
  const [itemModal, setItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Instrumentación');
  const [quantity, setQuantity] = useState('10');
  const [minStock, setMinStock] = useState('4');
  const [status, setStatus] = useState('Disponible');
  const [defectiveCount, setDefectiveCount] = useState('0');
  const [location, setLocation] = useState('');
  const [itemError, setItemError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Modal Préstamo
  const [loanModalItem, setLoanModalItem] = useState(null);
  const [borrowerName, setBorrowerName] = useState('');
  const [loanQty, setLoanQty] = useState('1');
  const [loanError, setLoanError] = useState('');

  // Modal Material por Asignatura
  const [reqModal, setReqModal] = useState(false);
  const [reqSubject, setReqSubject] = useState('');
  const [reqProfessor, setReqProfessor] = useState('');
  const [reqItemId, setReqItemId] = useState('');
  const [reqQty, setReqQty] = useState('10');
  const [reqError, setReqError] = useState('');

  // Alertas globales de stock bajo
  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.quantity <= i.minStock),
    [inventory]
  );

  // Lista filtrada de material
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesText =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      const matchesCat =
        selectedCategory === 'Todas' || item.category === selectedCategory;

      const matchesQuick =
        quickFilter === 'all' ||
        (quickFilter === 'low' && item.quantity <= item.minStock) ||
        (quickFilter === 'defective' &&
          (item.status === 'Defectuoso' || item.defectiveCount > 0));

      return matchesText && matchesCat && matchesQuick;
    });
  }, [inventory, searchQuery, selectedCategory, quickFilter]);

  // Sugerencias de nombres de asignaturas existentes
  const knownSubjects = useMemo(() => {
    const setNames = new Set([
      ...shifts.map((s) => s.subject),
      ...subjectMaterials.map((sm) => sm.subject),
    ]);
    return Array.from(setNames);
  }, [shifts, subjectMaterials]);

  // --- Handlers Catálogo ---
  const openCreateItem = () => {
    setEditingItem(null);
    setName('');
    setCategory('Instrumentación');
    setQuantity('10');
    setMinStock('5');
    setStatus('Disponible');
    setDefectiveCount('0');
    setLocation('');
    setItemError('');
    setItemModal(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setQuantity(String(item.quantity));
    setMinStock(String(item.minStock));
    setStatus(item.status);
    setDefectiveCount(String(item.defectiveCount || 0));
    setLocation(item.location);
    setItemError('');
    setItemModal(true);
  };

  const handleSaveItem = async () => {
    setItemError('');
    const payload = {
      name,
      category,
      quantity,
      minStock,
      status,
      defectiveCount,
      location,
    };
    const res = editingItem
      ? await updateInventoryItem(editingItem.id, payload)
      : await addInventoryItem(payload);

    if (!res.ok) {
      setItemError(res.error);
      return;
    }
    setItemModal(false);
  };

  // --- Handlers Préstamos ---
  const openLoanModal = (item) => {
    setLoanModalItem(item);
    setBorrowerName(currentUser?.name || '');
    setLoanQty('1');
    setLoanError('');
  };

  const handleConfirmLoan = async () => {
    if (!loanModalItem) return;
    setLoanError('');
    const res = await createLoan({
      itemId: loanModalItem.id,
      borrowerName,
      quantity: loanQty,
    });
    if (!res.ok) {
      setLoanError(res.error);
      return;
    }
    setLoanModalItem(null);
  };

  // --- Handlers Material por Asignatura ---
  const openRequirementModal = () => {
    setReqSubject(knownSubjects[0] || '');
    setReqProfessor(currentUser?.name || '');
    setReqItemId(inventory[0]?.id || '');
    setReqQty('10');
    setReqError('');
    setReqModal(true);
  };

  const handleSaveRequirement = async () => {
    setReqError('');
    const res = await upsertSubjectRequirement({
      subject: reqSubject,
      professor: reqProfessor,
      itemId: reqItemId,
      requiredQty: reqQty,
    });
    if (!res.ok) {
      setReqError(res.error);
      return;
    }
    setReqModal(false);
  };

  // --- Renderizadores ---
  const renderCatalogItem = ({ item }) => {
    const isLowStock = item.quantity <= item.minStock;
    const isDefective = item.status === 'Defectuoso' || item.defectiveCount > 0;
    const confirmingDelete = confirmDeleteId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{item.category}</Text>
          </View>

          <View style={styles.badgesRight}>
            {isLowStock ? (
              <View style={styles.lowStockBadge}>
                <Ionicons name="warning" size={12} color={COLORS.warning} />
                <Text style={styles.lowStockBadgeText}>Stock bajo</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.statusBadge,
                item.status === 'Defectuoso'
                  ? styles.statusDefective
                  : item.status === 'Bajo mantenimiento'
                  ? styles.statusMaint
                  : styles.statusOk,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  item.status === 'Defectuoso'
                    ? { color: COLORS.danger }
                    : item.status === 'Bajo mantenimiento'
                    ? { color: COLORS.warning }
                    : { color: COLORS.success },
                ]}
              >
                {item.status}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.itemTitle}>{item.name}</Text>

        <View style={styles.detailsGrid}>
          <View style={styles.detailRow}>
            <Ionicons name="layers-outline" size={15} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>
              Cantidad: <Text style={styles.boldText}>{item.quantity} uds.</Text> (mín.{' '}
              {item.minStock})
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={15} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>{item.location}</Text>
          </View>

          {isDefective ? (
            <View style={styles.detailRow}>
              <Ionicons name="alert-circle-outline" size={15} color={COLORS.danger} />
              <Text style={[styles.detailText, { color: COLORS.danger }]}>
                Unidades marcadas defectuosas: {Math.max(1, item.defectiveCount || 0)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Botonera de acciones */}
        {confirmingDelete ? (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>¿Dar de baja este material?</Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelMiniBtn}
                onPress={() => setConfirmDeleteId(null)}
              >
                <Text style={styles.cancelMiniText}>No</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteMiniBtn}
                onPress={async () => {
                  await deleteInventoryItem(item.id);
                  setConfirmDeleteId(null);
                }}
              >
                <Text style={styles.deleteMiniText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[
                styles.loanActionBtn,
                (item.quantity === 0 || item.status === 'Defectuoso') &&
                  styles.btnDisabled,
              ]}
              disabled={item.quantity === 0 || item.status === 'Defectuoso'}
              onPress={() => openLoanModal(item)}
            >
              <Ionicons name="swap-horizontal-outline" size={15} color="#FFFFFF" />
              <Text style={styles.loanActionText}>Pedir / Prestar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.defectBtn,
                item.status === 'Defectuoso' && styles.defectBtnActive,
              ]}
              onPress={() => toggleDefectiveItem(item.id)}
            >
              <Ionicons
                name="build-outline"
                size={15}
                color={item.status === 'Defectuoso' ? COLORS.success : COLORS.warning}
              />
              <Text
                style={[
                  styles.defectBtnText,
                  item.status === 'Defectuoso' && { color: COLORS.success },
                ]}
              >
                {item.status === 'Defectuoso' ? 'Reparado' : 'Defectuoso'}
              </Text>
            </TouchableOpacity>

            {canManage ? (
              <>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => openEditItem(item)}
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconBtn, styles.iconBtnDanger]}
                  onPress={() => setConfirmDeleteId(item.id)}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        )}
      </View>
    );
  };

  const renderLoanItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View
          style={[
            styles.statusBadge,
            item.returned ? styles.statusOk : styles.statusMaint,
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              { color: item.returned ? COLORS.success : COLORS.warning },
            ]}
          >
            {item.returned ? 'Devuelto' : 'En préstamo'}
          </Text>
        </View>
        <Text style={styles.loanDateText}>Salida: {item.loanDate}</Text>
      </View>

      <Text style={styles.itemTitle}>{item.itemName}</Text>
      <Text style={styles.detailText}>
        Solicitante: <Text style={styles.boldText}>{item.userName}</Text> · Cantidad:{' '}
        <Text style={styles.boldText}>{item.quantity} uds.</Text>
      </Text>

      {item.returned ? (
        <Text style={styles.returnedNote}>Devuelto el {item.returnDate}</Text>
      ) : (
        <TouchableOpacity
          style={styles.returnBtn}
          onPress={() => returnLoan(item.id)}
        >
          <Ionicons name="checkmark-done-outline" size={17} color="#FFFFFF" />
          <Text style={styles.returnBtnText}>Registrar devolución</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderSubjectGroup = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.subjectHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>{item.subject}</Text>
          <Text style={styles.detailText}>Docente: {item.professor}</Text>
        </View>
        <Ionicons name="school-outline" size={22} color={COLORS.primary} />
      </View>

      <View style={styles.reqList}>
        {item.requirements.map((req) => {
          const stockObj = inventory.find((i) => i.id === req.itemId);
          const currentQty = stockObj ? stockObj.quantity : 0;
          const enough = currentQty >= req.requiredQty;

          return (
            <View key={`${item.id}-${req.itemId}`} style={styles.reqRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reqItemName}>{req.itemName}</Text>
                <Text
                  style={[
                    styles.reqStockInfo,
                    { color: enough ? COLORS.success : COLORS.danger },
                  ]}
                >
                  Necesita: {req.requiredQty} uds. · En stock: {currentQty} uds.{' '}
                  {enough ? '(Cubierto)' : '(Falta stock)'}
                </Text>
              </View>
              {canManage ? (
                <TouchableOpacity
                  onPress={() => removeSubjectRequirement(item.id, req.itemId)}
                >
                  <Ionicons name="close-circle" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Selector superior de las 3 secciones del módulo */}
      <View style={styles.topBar}>
        {lowStockItems.length > 0 ? (
          <TouchableOpacity
            style={styles.alertStockBanner}
            onPress={() => {
              setSection('catalog');
              setQuickFilter(quickFilter === 'low' ? 'all' : 'low');
            }}
          >
            <Ionicons name="warning" size={18} color={COLORS.warning} />
            <Text style={styles.alertStockText}>
              Aviso de stock bajo en {lowStockItems.length}{' '}
              {lowStockItems.length === 1 ? 'material' : 'materiales'} (pulsa para ver)
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segBtn, section === 'catalog' && styles.segBtnActive]}
            onPress={() => setSection('catalog')}
          >
            <Text
              style={[styles.segText, section === 'catalog' && styles.segTextActive]}
            >
              Material ({inventory.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segBtn, section === 'loans' && styles.segBtnActive]}
            onPress={() => setSection('loans')}
          >
            <Text style={[styles.segText, section === 'loans' && styles.segTextActive]}>
              Préstamos ({loans.filter((l) => !l.returned).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segBtn, section === 'subjects' && styles.segBtnActive]}
            onPress={() => setSection('subjects')}
          >
            <Text
              style={[styles.segText, section === 'subjects' && styles.segTextActive]}
            >
              Por asignatura
            </Text>
          </TouchableOpacity>
        </View>

        {/* Buscador y filtros solo en Catálogo */}
        {section === 'catalog' ? (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por nombre, categoría o armario..."
                placeholderTextColor={COLORS.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.quickFilterRow}>
              {[
                { id: 'all', label: 'Todos' },
                { id: 'low', label: 'Stock bajo' },
                { id: 'defective', label: 'Defectuosos' },
              ].map((qf) => {
                const active = quickFilter === qf.id;
                return (
                  <TouchableOpacity
                    key={qf.id}
                    style={[styles.qfPill, active && styles.qfPillActive]}
                    onPress={() => setQuickFilter(qf.id)}
                  >
                    <Text style={[styles.qfText, active && styles.qfTextActive]}>
                      {qf.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : null}
      </View>

      {/* Contenido principal por pestaña */}
      {section === 'catalog' ? (
        <FlatList
          data={filteredInventory}
          keyExtractor={(item) => item.id}
          renderItem={renderCatalogItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cube-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No se encontraron materiales</Text>
              <Text style={styles.emptySub}>
                Cambia los filtros de búsqueda o añade un nuevo elemento al inventario.
              </Text>
            </View>
          }
        />
      ) : section === 'loans' ? (
        <FlatList
          data={loans}
          keyExtractor={(item) => item.id}
          renderItem={renderLoanItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons
                name="swap-horizontal-outline"
                size={40}
                color={COLORS.textMuted}
              />
              <Text style={styles.emptyTitle}>Sin préstamos registrados</Text>
              <Text style={styles.emptySub}>
                Desde la pestaña "Material" puedes registrar préstamos y devoluciones.
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={subjectMaterials}
          keyExtractor={(item) => item.id}
          renderItem={renderSubjectGroup}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="list-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Sin previsiones por asignatura</Text>
              <Text style={styles.emptySub}>
                Los profesores pueden indicar qué materiales y stock requiere cada
                asignatura.
              </Text>
            </View>
          }
        />
      )}

      {/* Botón flotante contextual */}
      {canManage && section === 'catalog' ? (
        <TouchableOpacity style={styles.fab} onPress={openCreateItem}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.fabText}>Alta material</Text>
        </TouchableOpacity>
      ) : null}

      {canManage && section === 'subjects' ? (
        <TouchableOpacity style={styles.fab} onPress={openRequirementModal}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.fabText}>Pedir stock asignatura</Text>
        </TouchableOpacity>
      ) : null}

      {/* Modal Alta / Modificación de Material */}
      <Modal visible={itemModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingItem ? 'Modificar material' : 'Alta de material'}
              </Text>
              <TouchableOpacity onPress={() => setItemModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {itemError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{itemError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Nombre del componente / equipo *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Generador de Funciones Rigol"
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Categoría *</Text>
              <View style={styles.chipsWrap}>
                {CATEGORIES.filter((c) => c !== 'Todas').map((cat) => {
                  const selected = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.formChip, selected && styles.formChipActive]}
                      onPress={() => setCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          selected && styles.formChipTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.twoCols}>
                <View style={styles.col}>
                  <Text style={styles.label}>Cantidad actual *</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={quantity}
                    onChangeText={setQuantity}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Aviso stock mínimo *</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={minStock}
                    onChangeText={setMinStock}
                  />
                </View>
              </View>

              <Text style={styles.label}>Estado *</Text>
              <View style={styles.chipsWrap}>
                {ITEM_STATUSES.map((st) => {
                  const selected = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.formChip, selected && styles.formChipActive]}
                      onPress={() => setStatus(st)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          selected && styles.formChipTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Ubicación en el laboratorio *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Armario B - Balda 3"
                placeholderTextColor={COLORS.textMuted}
                value={location}
                onChangeText={setLocation}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setItemModal(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveItem}>
                  <Text style={styles.saveBtnText}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Registrar Préstamo */}
      <Modal visible={Boolean(loanModalItem)} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Registrar préstamo</Text>
              <TouchableOpacity onPress={() => setLoanModalItem(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {loanModalItem ? (
              <>
                <Text style={styles.modalSub}>
                  {loanModalItem.name} (Disponibles: {loanModalItem.quantity} uds.)
                </Text>

                {loanError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                    <Text style={styles.errorText}>{loanError}</Text>
                  </View>
                ) : null}

                <Text style={styles.label}>Persona que retira el material</Text>
                <TextInput
                  style={styles.input}
                  value={borrowerName}
                  onChangeText={setBorrowerName}
                  placeholder="Nombre del alumno o profesor"
                />

                <Text style={styles.label}>Unidades a prestar</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={loanQty}
                  onChangeText={setLoanQty}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setLoanModalItem(null)}
                  >
                    <Text style={styles.cancelBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleConfirmLoan}>
                    <Text style={styles.saveBtnText}>Confirmar préstamo</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Material requerido por Asignatura */}
      <Modal visible={reqModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Material requerido por asignatura</Text>
              <TouchableOpacity onPress={() => setReqModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {reqError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{reqError}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Asignatura *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Electrónica Digital"
                value={reqSubject}
                onChangeText={setReqSubject}
              />
              {knownSubjects.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsScroll}
                >
                  {knownSubjects.map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      style={[
                        styles.filterChip,
                        reqSubject === sub && styles.filterChipActive,
                      ]}
                      onPress={() => setReqSubject(sub)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          reqSubject === sub && styles.filterChipTextActive,
                        ]}
                      >
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={styles.label}>Profesor responsable</Text>
              <TextInput
                style={styles.input}
                value={reqProfessor}
                onChangeText={setReqProfessor}
              />

              <Text style={styles.label}>Selecciona material del inventario *</Text>
              <View style={styles.chipsWrap}>
                {inventory.map((inv) => {
                  const selected = reqItemId === inv.id;
                  return (
                    <TouchableOpacity
                      key={inv.id}
                      style={[styles.formChip, selected && styles.formChipActive]}
                      onPress={() => setReqItemId(inv.id)}
                    >
                      <Text
                        style={[
                          styles.formChipText,
                          selected && styles.formChipTextActive,
                        ]}
                      >
                        {inv.name} ({inv.quantity})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Stock necesario para la asignatura *</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={reqQty}
                onChangeText={setReqQty}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setReqModal(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveRequirement}>
                  <Text style={styles.saveBtnText}>Guardar requisito</Text>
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
  topBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  alertStockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 10,
  },
  alertStockText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    marginTop: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },
  chipsScroll: {
    gap: 7,
    paddingTop: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  filterChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  quickFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  qfPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.background,
  },
  qfPillActive: {
    backgroundColor: COLORS.secondary,
  },
  qfText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  qfTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 95,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  categoryBadge: {
    backgroundColor: COLORS.infoLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.info,
  },
  badgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lowStockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  lowStockBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.warning,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusOk: {
    backgroundColor: COLORS.successLight,
  },
  statusMaint: {
    backgroundColor: COLORS.warningLight,
  },
  statusDefective: {
    backgroundColor: COLORS.dangerLight,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  detailsGrid: {
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  boldText: {
    fontWeight: '700',
    color: COLORS.text,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  loanActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    height: 36,
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  btnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  loanActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  defectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningLight,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  defectBtnActive: {
    backgroundColor: COLORS.successLight,
  },
  defectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnDanger: {
    backgroundColor: COLORS.dangerLight,
  },
  confirmBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.dangerLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelMiniBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  cancelMiniText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  deleteMiniBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  deleteMiniText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loanDateText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  returnedNote: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.success,
    fontWeight: '600',
  },
  returnBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.success,
    height: 38,
    borderRadius: 9,
  },
  returnBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reqList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 8,
  },
  reqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 10,
    gap: 8,
  },
  reqItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  reqStockInfo: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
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
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 10,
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
    fontSize: 12,
    fontWeight: '700',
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
  twoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  formChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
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
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 8,
  },
  cancelBtn: {
    flex: 1,
    height: 45,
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
    height: 45,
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

