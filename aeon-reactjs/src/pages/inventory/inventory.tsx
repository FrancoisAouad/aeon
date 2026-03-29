import React, { useState, useEffect, useRef } from 'react';
import { Button } from 'primereact/button';
import { InventoryService } from './inventory.service';
import { InventoryItem } from '../../global/global.interfaces';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './inventory.css';

interface LazyTableState {
  first: number; rows: number; page: number;
  sortField: string; sortOrder: 1 | -1; globalFilter: string;
}

export const InventoryPage = () => {
  // --- Grid & Selection State ---
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<InventoryItem[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  // --- Modal & Form State ---
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<InventoryItem>>({});
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [lazyParams, setLazyParams] = useState<LazyTableState>({
    first: 0, rows: 10, page: 1, sortField: 'sku', sortOrder: 1, globalFilter: ''
  });

  useEffect(() => { loadData(); }, [lazyParams]);

  /**
   * @function loadData - Fetches paginated inventory from the Aeon API
   */
  const loadData = async () => {
    setLoading(true);
    try {
      const result = await InventoryService.getAll({
        page: lazyParams.page, limit: lazyParams.rows, search: lazyParams.globalFilter,
        sortBy: lazyParams.sortField, sort: lazyParams.sortOrder === 1 ? 'asc' : 'desc'
      });
      setData(result.data);
      setTotalRecords(result.meta?.total || result.data.length);
    } catch (e) {
      showToast(EToastType.ERROR, 'Failed to synchronize inventory with backend.');
    } finally {
      setLoading(false);
    }
  };

  // --- Sorting & Selection ---
  const handleSort = (field: string) => {
    const isAsc = lazyParams.sortField === field && lazyParams.sortOrder === 1;
    setLazyParams(prev => ({ ...prev, sortField: field, sortOrder: isAsc ? -1 : 1 }));
  };

  const toggleSelection = (id: string) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleAll = () => {
    if (selectedItems.length === data.length && data.length > 0) setSelectedItems([]);
    else setSelectedItems(data.map(d => d.id));
  };

  // --- CRUD Operations ---

  const handleEditClick = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditFormData({ ...item });
  };

  const handleEditChange = (field: keyof InventoryItem, value: any) => {
    setEditFormData(prev => ({ ...prev, [field]: value }));
  };

  const saveEdit = async (id: string) => {
    try {
      await InventoryService.update(id, editFormData);
      setData(data.map(d => d.id === id ? { ...d, ...editFormData } as InventoryItem : d));
      setEditingId(null);
      showToast(EToastType.SUCCESS, `Asset SKU ${editFormData.sku} updated successfully.`);
    } catch (e) {
      showToast(EToastType.ERROR, 'Update failed. Verify unique SKU constraints.');
    }
  };

  /**
   * @function handleDeleteMany - Executes bulk decommission of selected assets
   */
  const handleDeleteMany = async () => {
    setIsDeleting(true);
    try {
      await InventoryService.deleteBatch(selectedItems);
      showToast(EToastType.SUCCESS, `${selectedItems.length} items have been deleted.`);
      setSelectedItems([]);
      setShowBulkDeleteDialog(false);
      loadData();
    } catch (e) {
      showToast(EToastType.ERROR, 'Failed to delete the selected items.');
    } finally {
      setIsDeleting(false);
    }
  };

  // --- View Helpers ---
  const exportCSV = () => {
    const headers = ['SKU', 'Product Name', 'Category', 'Quantity', 'Unit Price', 'Status'];
    const csvRows = data.map(i => [
      i.sku, i.name, i.category, i.quantity, i.unitPrice, i.inventoryStatus
    ].map(val => `"${val}"`).join(','));

    const blob = new Blob([[headers.join(','), ...csvRows].join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `aeon_inventory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const getStatusSeverity = (status: string) => {
    if (status === 'In Stock') return 'success';
    if (status === 'Low Stock') return 'warning';
    return 'danger';
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const totalPages = Math.ceil(totalRecords / lazyParams.rows);
  const SortIcon = ({ field }: { field: string }) => (
    <span className={`m-sort-icon ${lazyParams.sortField === field ? 'active' : 'inactive'}`}>
      {lazyParams.sortField === field && lazyParams.sortOrder === -1 ? ' ↓' : ' ↑'}
    </span>
  );

  return (
    <div className="m-layout">
      <div className="m-card">
        {/* --- Toolbar --- */}
        <div className="m-toolbar">
          <div className="flex-gap-2 align-items-center">
            <div className="m-search-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input
                type="text" placeholder="Search..."
                value={lazyParams.globalFilter}
                onChange={(e) => setLazyParams({ ...lazyParams, globalFilter: e.target.value, page: 1, first: 0 })}
              />
            </div>
            {selectedItems.length > 0 && (
              <button
                className="m-btn m-btn-danger shadow-1 flex align-items-center gap-2"
                onClick={() => setShowBulkDeleteDialog(true)}
              >
                <i className="pi pi-trash" />
                Delete Selected ({selectedItems.length})
              </button>
            )}
          </div>
          <div className="flex-gap-2">
            <button className="m-btn m-btn-ghost" onClick={exportCSV}>
              <i className="pi pi-download mr-2" />
              Export
            </button>
            <button className="m-btn m-btn-primary shadow-1" onClick={() => { }}>
              <i className="pi pi-plus mr-2" />
              Add Item
            </button>
          </div>
        </div>

        {/* --- Data Grid --- */}
        <div className="m-table-container">
          <table className="m-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input type="checkbox" className="m-checkbox" onChange={toggleAll} checked={data.length > 0 && selectedItems.length === data.length} />
                </th>
                <th style={{ width: '15%', cursor: 'pointer' }} onClick={() => handleSort('sku')}>SKU <SortIcon field="sku" /></th>
                <th style={{ width: '25%', cursor: 'pointer' }} onClick={() => handleSort('name')}>Product Name <SortIcon field="name" /></th>
                <th style={{ width: '15%', cursor: 'pointer' }} onClick={() => handleSort('category')}>Category <SortIcon field="category" /></th>
                <th style={{ width: '10%', cursor: 'pointer' }} onClick={() => handleSort('quantity')}>QTY <SortIcon field="quantity" /></th>
                <th style={{ width: '12%', cursor: 'pointer' }} onClick={() => handleSort('unitPrice')}>Unit Price <SortIcon field="unitPrice" /></th>
                <th style={{ width: '13%', cursor: 'pointer' }} onClick={() => handleSort('inventoryStatus')}>Status <SortIcon field="inventoryStatus" /></th>
                <th style={{ width: '10%', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="m-empty-state">Loading inventory catalog...</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={8} className="m-empty-state">No inventory matching current criteria.</td></tr>
              ) : (
                data.map((item) => {
                  const isEditing = editingId === item.id;
                  const isSelected = selectedItems.includes(item.id);

                  return (
                    <tr key={item.id} className={isSelected ? 'selected-row' : ''}>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" className="m-checkbox" checked={isSelected} onChange={() => toggleSelection(item.id)} />
                      </td>

                      {isEditing ? (
                        <>
                          <td><input className="m-input" value={editFormData.sku || ''} onChange={(e) => handleEditChange('sku', e.target.value)} /></td>
                          <td><input className="m-input" value={editFormData.name || ''} onChange={(e) => handleEditChange('name', e.target.value)} /></td>
                          <td><input className="m-input" value={editFormData.category || ''} onChange={(e) => handleEditChange('category', e.target.value)} /></td>
                          <td><input type="number" className="m-input" value={editFormData.quantity || 0} onChange={(e) => handleEditChange('quantity', Number(e.target.value))} /></td>
                          <td><input type="number" step="0.01" className="m-input" value={editFormData.unitPrice || 0} onChange={(e) => handleEditChange('unitPrice', Number(e.target.value))} /></td>
                          <td>
                            <select className="m-select" value={editFormData.inventoryStatus || ''} onChange={(e) => handleEditChange('inventoryStatus', e.target.value)}>
                              <option value="In Stock">In Stock</option>
                              <option value="Low Stock">Low Stock</option>
                              <option value="Out of Stock">Out of Stock</option>
                            </select>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="font-mono text-xs text-subtle">{item.sku}</td>
                          <td className="font-medium text-main">{item.name}</td>
                          <td className="text-subtle">{item.category}</td>
                          <td className="font-mono">{item.quantity}</td>
                          <td className="font-mono">{formatCurrency(item.unitPrice)}</td>
                          <td>
                            <span className={`m-badge m-badge-${getStatusSeverity(item.inventoryStatus)}`}>
                              {item.inventoryStatus}
                            </span>
                          </td>
                        </>
                      )}

                      <td>
                        <div className="m-actions" style={{ justifyContent: 'center' }}>
                          {isEditing ? (
                            <>
                              <button className="m-icon-btn text-success" onClick={() => saveEdit(item.id)} title="Save changes">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                              </button>
                              <button className="m-icon-btn text-subtle" onClick={() => setEditingId(null)} title="Discard changes">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                              </button>
                            </>
                          ) : (
                            <button className="m-icon-btn" onClick={() => handleEditClick(item)} title="Edit Row">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* --- Pagination --- */}
        <div className="m-pagination">
          <span className="m-page-info">
            {totalRecords === 0 ? '0 items total' : `${lazyParams.first + 1}–${Math.min(lazyParams.first + lazyParams.rows, totalRecords)} of ${totalRecords}`}
          </span>
          <div className="m-page-controls">
            <select className="m-select" value={lazyParams.rows} onChange={(e) => setLazyParams({ ...lazyParams, rows: Number(e.target.value), page: 1, first: 0 })}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <div className="m-btn-group">
              <button className="m-page-btn" disabled={lazyParams.page === 1} onClick={() => setLazyParams(p => ({ ...p, page: p.page - 1, first: p.first - p.rows }))}>Prev</button>
              <button className="m-page-btn" disabled={lazyParams.page >= totalPages || totalRecords === 0} onClick={() => setLazyParams(p => ({ ...p, page: p.page + 1, first: p.first + p.rows }))}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {showBulkDeleteDialog && (
        <div className="m-modal-backdrop">
          <div className="m-modal m-modal-sm">
            <div className="m-modal-body pt-4 text-center">
              <div className="m-warning-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <h3 className="mt-4 mb-2">Batch Decommission</h3>
              <p className="text-subtle text-sm line-height-tight">
                Are you sure you want to permanently delete <strong>{selectedItems.length} items</strong>? This action cannot be reversed.
              </p>
            </div>
            <div className="m-modal-footer dual-buttons">
              <button className="m-btn m-btn-ghost w-full" onClick={() => setShowBulkDeleteDialog(false)}>Cancel</button>
              <button className="m-btn m-btn-danger w-full" onClick={handleDeleteMany} disabled={isDeleting}>
                {isDeleting ? 'Deleting...' : 'Delete Items'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};