import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Search, Download, Plus, Trash2, Pencil, Check, X, ChevronLeft, ChevronRight, AlertTriangle, Package } from 'lucide-react';
import { InventoryService } from './inventory.service';
import { InventoryItem } from '../../global/global.interfaces';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './inventory.scss';

// ─── Types ────────────────────────────────────────────────────────────────────
type SortOrder = 1 | -1;

interface LazyState {
  page: number;
  rows: number;
  first: number;
  sortField: string;
  sortOrder: SortOrder;
  search: string;
}

const INITIAL_STATE: LazyState = {
  page: 1,
  rows: 10,
  first: 0,
  sortField: 'sku',
  sortOrder: 1,
  search: '',
};

const STATUS_OPTIONS = ['In Stock', 'Low Stock', 'Out of Stock'] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

const getStatusClass = (status: string) => {
  if (status === 'In Stock') return 'badge--success';
  if (status === 'Low Stock') return 'badge--warning';
  return 'badge--danger';
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const SortHeader = memo<{
  label: string;
  field: string;
  active: string;
  order: SortOrder;
  onSort: (f: string) => void;
  width?: string;
}>(({ label, field, active, order, onSort, width }) => (
  <th
    className="inv-table__head inv-table__head--sortable"
    onClick={() => onSort(field)}
    style={width ? { width } : undefined}
  >
    <span>{label}</span>
    <span className={`sort-icon ${active === field ? 'sort-icon--active' : ''}`}>
      {active === field ? (order === 1 ? '↑' : '↓') : '↕'}
    </span>
  </th>
));
SortHeader.displayName = 'SortHeader';

const TableSkeleton = memo(() => (
  <tbody>
    {Array.from({ length: 5 }, (_, i) => (
      <tr key={i}>
        {Array.from({ length: 8 }, (_, j) => (
          <td key={j} className="inv-table__cell">
            <div
              className="skeleton-line"
              style={{ width: `${40 + Math.random() * 50}%`, animationDelay: `${(i * 8 + j) * 30}ms` }}
            />
          </td>
        ))}
      </tr>
    ))}
  </tbody>
));
TableSkeleton.displayName = 'TableSkeleton';

const EmptyState = memo(() => (
  <tbody>
    <tr>
      <td colSpan={8} className="inv-table__empty">
        <div className="inv-empty">
          <Package size={24} />
          <p>No inventory items found</p>
        </div>
      </td>
    </tr>
  </tbody>
));
EmptyState.displayName = 'EmptyState';

// ─── Delete Modal ─────────────────────────────────────────────────────────────
const DeleteModal = memo<{
  count: number;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}>(({ count, isDeleting, onClose, onConfirm }) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal modal--sm" onClick={(e) => e.stopPropagation()} role="alertdialog">
      <div className="modal__body modal__body--centered">
        <div className="modal__warning-icon">
          <AlertTriangle size={24} />
        </div>
        <h3 className="modal__confirm-title">Delete {count} Item{count > 1 ? 's' : ''}</h3>
        <p className="modal__confirm-text">
          Are you sure you want to permanently delete{' '}
          <strong>{count} selected item{count > 1 ? 's' : ''}</strong>? This action cannot be reversed.
        </p>
      </div>
      <div className="modal__footer">
        <button className="btn btn--ghost" onClick={onClose} type="button" disabled={isDeleting}>
          Cancel
        </button>
        <button className="btn btn--danger" onClick={onConfirm} type="button" disabled={isDeleting}>
          {isDeleting ? 'Deleting...' : 'Delete Items'}
        </button>
      </div>
    </div>
  </div>
));
DeleteModal.displayName = 'DeleteModal';

// ─── Inventory Page ───────────────────────────────────────────────────────────
export const InventoryPage: React.FC = () => {
  const [data, setData] = useState<InventoryItem[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useState<LazyState>(INITIAL_STATE);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<InventoryItem>>({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const totalPages = useMemo(
    () => (totalRecords > 0 ? Math.ceil(totalRecords / params.rows) : 0),
    [totalRecords, params.rows],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await InventoryService.getAll({
        page: params.page,
        limit: params.rows,
        search: params.search,
        sortBy: params.sortField,
        sort: params.sortOrder === 1 ? 'asc' : 'desc',
      });
      setData(result.data || []);
      setTotalRecords(result.meta?.total ?? result.data?.length ?? 0);
    } catch {
      showToast(EToastType.ERROR, 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Sorting ─────────────────────────────────────────────────────────────────
  const handleSort = useCallback((field: string) => {
    setParams((prev) => ({
      ...prev,
      sortField: field,
      sortOrder: prev.sortField === field && prev.sortOrder === 1 ? -1 : 1,
    }));
  }, []);

  // ── Search ──────────────────────────────────────────────────────────────────
  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setParams((prev) => ({ ...prev, search: e.target.value, page: 1, first: 0 }));
  }, []);

  // ── Pagination ──────────────────────────────────────────────────────────────
  const handleRowsChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setParams((prev) => ({ ...prev, rows: Number(e.target.value), page: 1, first: 0 }));
  }, []);

  const handlePrev = useCallback(() => {
    setParams((prev) => ({ ...prev, page: prev.page - 1, first: prev.first - prev.rows }));
  }, []);

  const handleNext = useCallback(() => {
    setParams((prev) => ({ ...prev, page: prev.page + 1, first: prev.first + prev.rows }));
  }, []);

  // ── Selection ───────────────────────────────────────────────────────────────
  const toggleSelection = useCallback((id: string) => {
    setSelectedItems((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedItems((prev) =>
      prev.length === data.length && data.length > 0 ? [] : data.map((d) => d.id),
    );
  }, [data]);

  // ── Inline Edit ─────────────────────────────────────────────────────────────
  const handleEditClick = useCallback((item: InventoryItem) => {
    setEditingId(item.id);
    setEditForm({ ...item });
  }, []);

  const handleEditChange = useCallback((field: keyof InventoryItem, value: any) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const saveEdit = useCallback(
    async (id: string) => {
      try {
        await InventoryService.update(id, editForm);
        setData((prev) =>
          prev.map((d) => (d.id === id ? ({ ...d, ...editForm } as InventoryItem) : d)),
        );
        setEditingId(null);
        showToast(EToastType.SUCCESS, `Item ${editForm.sku} updated.`);
      } catch {
        showToast(EToastType.ERROR, 'Update failed.');
      }
    },
    [editForm],
  );

  const cancelEdit = useCallback(() => setEditingId(null), []);

  // ── Bulk Delete ─────────────────────────────────────────────────────────────
  const handleDeleteMany = useCallback(async () => {
    setIsDeleting(true);
    try {
      await InventoryService.deleteBatch(selectedItems);
      showToast(EToastType.SUCCESS, `${selectedItems.length} items deleted.`);
      setSelectedItems([]);
      setShowDeleteModal(false);
      loadData();
    } catch {
      showToast(EToastType.ERROR, 'Failed to delete items.');
    } finally {
      setIsDeleting(false);
    }
  }, [selectedItems, loadData]);

  // ── Export ──────────────────────────────────────────────────────────────────
  const handleExport = useCallback(() => {
    const headers = ['SKU', 'Product Name', 'Category', 'Quantity', 'Unit Price', 'Status'];
    const rows = data.map((i) =>
      [i.sku, i.name, i.category, i.quantity, i.unitPrice, i.inventoryStatus]
        .map((v) => `"${v}"`)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  // ── Pagination display ──────────────────────────────────────────────────────
  const paginationInfo = useMemo(() => {
    if (totalRecords === 0) return '0 records';
    const start = Math.min(params.first + 1, totalRecords);
    const end = Math.min(params.first + params.rows, totalRecords);
    return `${start}–${end} of ${totalRecords.toLocaleString()}`;
  }, [totalRecords, params.first, params.rows]);

  return (
    <div className="inv-page">
      <header className="inv-page__topbar">
        <div>
          <h1 className="inv-page__title">Inventory</h1>
          <p className="inv-page__subtitle">
            {totalRecords > 0 ? `${totalRecords.toLocaleString()} items` : 'No items'} in stock
          </p>
        </div>
      </header>

      <div className="inv-card">
        {/* Toolbar */}
        <div className="inv-toolbar">
          <div className="inv-toolbar__left">
            <div className="inv-search">
              <Search size={15} className="inv-search__icon" />
              <input
                className="inv-search__input"
                type="text"
                placeholder="Search inventory..."
                value={params.search}
                onChange={handleSearch}
              />
            </div>
            {selectedItems.length > 0 && (
              <button
                className="btn btn--danger"
                onClick={() => setShowDeleteModal(true)}
                type="button"
              >
                <Trash2 size={14} />
                Delete ({selectedItems.length})
              </button>
            )}
          </div>
          <div className="inv-toolbar__right">
            <button className="btn btn--ghost" onClick={handleExport} type="button">
              <Download size={15} />
              Export
            </button>
            <button className="btn btn--primary" type="button">
              <Plus size={15} />
              Add Item
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th className="inv-table__head inv-table__head--check" style={{ width: '40px' }}>
                  <input
                    type="checkbox"
                    className="inv-checkbox"
                    onChange={toggleAll}
                    checked={data.length > 0 && selectedItems.length === data.length}
                  />
                </th>
                <SortHeader label="SKU" field="sku" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="13%" />
                <SortHeader label="Product Name" field="name" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="25%" />
                <SortHeader label="Category" field="category" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="15%" />
                <SortHeader label="QTY" field="quantity" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="8%" />
                <SortHeader label="Unit Price" field="unitPrice" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="12%" />
                <SortHeader label="Status" field="inventoryStatus" active={params.sortField} order={params.sortOrder} onSort={handleSort} width="12%" />
                <th className="inv-table__head inv-table__head--center" style={{ width: '10%' }}>
                  Actions
                </th>
              </tr>
            </thead>

            {loading ? (
              <TableSkeleton />
            ) : data.length === 0 ? (
              <EmptyState />
            ) : (
              <tbody>
                {data.map((item) => {
                  const isEditing = editingId === item.id;
                  const isSelected = selectedItems.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`inv-table__row ${isSelected ? 'inv-table__row--selected' : ''}`}
                    >
                      <td className="inv-table__cell inv-table__cell--check">
                        <input
                          type="checkbox"
                          className="inv-checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelection(item.id)}
                        />
                      </td>

                      {isEditing ? (
                        <>
                          <td className="inv-table__cell">
                            <input
                              className="inv-input"
                              value={editForm.sku || ''}
                              onChange={(e) => handleEditChange('sku', e.target.value)}
                            />
                          </td>
                          <td className="inv-table__cell">
                            <input
                              className="inv-input"
                              value={editForm.name || ''}
                              onChange={(e) => handleEditChange('name', e.target.value)}
                            />
                          </td>
                          <td className="inv-table__cell">
                            <input
                              className="inv-input"
                              value={editForm.category || ''}
                              onChange={(e) => handleEditChange('category', e.target.value)}
                            />
                          </td>
                          <td className="inv-table__cell">
                            <input
                              className="inv-input"
                              type="number"
                              value={editForm.quantity ?? 0}
                              onChange={(e) => handleEditChange('quantity', Number(e.target.value))}
                            />
                          </td>
                          <td className="inv-table__cell">
                            <input
                              className="inv-input"
                              type="number"
                              step="0.01"
                              value={editForm.unitPrice ?? 0}
                              onChange={(e) => handleEditChange('unitPrice', Number(e.target.value))}
                            />
                          </td>
                          <td className="inv-table__cell">
                            <select
                              className="inv-select"
                              value={editForm.inventoryStatus || ''}
                              onChange={(e) => handleEditChange('inventoryStatus', e.target.value)}
                            >
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="inv-table__cell inv-table__cell--mono">{item.sku}</td>
                          <td className="inv-table__cell inv-table__cell--name">{item.name}</td>
                          <td className="inv-table__cell inv-table__cell--muted">{item.category}</td>
                          <td className="inv-table__cell inv-table__cell--mono">{item.quantity}</td>
                          <td className="inv-table__cell inv-table__cell--mono">{formatCurrency(item.unitPrice)}</td>
                          <td className="inv-table__cell">
                            <span className={`badge ${getStatusClass(item.inventoryStatus)}`}>
                              {item.inventoryStatus}
                            </span>
                          </td>
                        </>
                      )}

                      <td className="inv-table__cell inv-table__cell--actions">
                        {isEditing ? (
                          <>
                            <button
                              className="icon-btn icon-btn--success"
                              onClick={() => saveEdit(item.id)}
                              type="button"
                              aria-label="Save"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              onClick={cancelEdit}
                              type="button"
                              aria-label="Cancel"
                            >
                              <X size={15} />
                            </button>
                          </>
                        ) : (
                          <button
                            className="icon-btn"
                            onClick={() => handleEditClick(item)}
                            type="button"
                            aria-label="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>

        {/* Pagination */}
        <div className="inv-pagination">
          <span className="inv-pagination__info">{paginationInfo}</span>
          <div className="inv-pagination__controls">
            <select className="inv-pagination__select" value={params.rows} onChange={handleRowsChange}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <div className="inv-pagination__btns">
              <button disabled={params.page <= 1} onClick={handlePrev} type="button" aria-label="Previous">
                <ChevronLeft size={14} />
              </button>
              <span className="inv-pagination__page">{totalPages > 0 ? params.page : 0}</span>
              <button disabled={params.page >= totalPages || totalRecords === 0} onClick={handleNext} type="button" aria-label="Next">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteModal
          count={selectedItems.length}
          isDeleting={isDeleting}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteMany}
        />
      )}
    </div>
  );
};