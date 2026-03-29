import React, { useState, useEffect } from 'react';
import { AlarmsService } from './aws-alarms.service';
import { ACCOUNT_NAME_MAP } from './aws-alarms.config';
import './aws-alarms.css';

type SortOrder = 1 | -1;

interface LazyTableState {
  first: number;
  rows: number;
  page: number;
  sortField: string;
  sortOrder: SortOrder;
  globalFilter: string;
}

interface ToastMessage {
  type: 'success' | 'error';
  title: string;
  message: string;
}

export const AwsAlarmsPage = () => {
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [alarms, setAlarms] = useState<any[]>([]);
  const [lazyParams, setLazyParams] = useState<LazyTableState>({
    first: 0, rows: 10, page: 1, sortField: 'createdAt', sortOrder: -1, globalFilter: ''
  });

  const [viewDialog, setViewDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [selectedAlarm, setSelectedAlarm] = useState<any>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => { loadLazyData(); }, [lazyParams]);

  const showToast = (type: 'success' | 'error', title: string, message: string) => {
    setToast({ type, title, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadLazyData = async () => {
    setLoading(true);
    try {
      const result = await AlarmsService.getAll({
        page: lazyParams.page, limit: lazyParams.rows, search: lazyParams.globalFilter,
        sortBy: lazyParams.sortField, sort: lazyParams.sortOrder === 1 ? 'asc' : 'desc'
      });
      setAlarms(result.data);
      setTotalRecords(result.meta.total);
    } catch (e) {
      showToast('error', 'Sync Error', 'Could not connect to Aeon Backend');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: string) => {
    const isAsc = lazyParams.sortField === field && lazyParams.sortOrder === 1;
    setLazyParams(prev => ({
      ...prev,
      sortField: field,
      sortOrder: isAsc ? -1 : 1
    }));
  };

  const handleOpenView = async (alarm: any) => {
    try {
      const data = await AlarmsService.getOne(alarm.id);
      setSelectedAlarm(data);
      setViewDialog(true);
    } catch (e) {
      showToast('error', 'Error', 'Failed to load details');
    }
  };

  const executeDelete = async () => {
    try {
      await AlarmsService.delete(selectedAlarm.id);
      setDeleteDialog(false);
      showToast('success', 'Deleted', 'Alarm decommissioned');
      loadLazyData();
    } catch (e) {
      showToast('error', 'Error', 'Failed to delete');
    }
  };

  const exportCSV = () => {
    const headers = ['Alarm Name', 'Metric', 'Status', 'Threshold', 'Environment', 'Client', 'Instance ID'];
    const csvRows = alarms.map(a => [
      a.alarmName, a.metricName, a.state, a.threshold,
      ACCOUNT_NAME_MAP[a.awsAccountId] || 'PRODUCTION', a.clientId, a.instance
    ].map(val => `"${val}"`).join(','));

    const blob = new Blob([[headers.join(','), ...csvRows].join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alarms_export.csv';
    a.click();
  };

  const totalPages = Math.ceil(totalRecords / lazyParams.rows);

  // --- Icons ---
  const SortIcon = ({ field }: { field: string }) => {
    if (lazyParams.sortField !== field) return <span className="sort-icon inactive">↕</span>;
    return <span className="sort-icon active">{lazyParams.sortOrder === 1 ? '↑' : '↓'}</span>;
  };

  return (
    <div className="dd-layout">
      {/* Toast Notification */}
      {toast && (
        <div className={`dd-toast dd-toast-${toast.type}`}>
          <div className="dd-toast-content">
            <strong>{toast.title}</strong>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <div className="dd-card">
        {/* Toolbar */}
        <div className="dd-toolbar">
          <div className="dd-search-container">
            <svg className="dd-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              className="dd-search-input"
              placeholder="Search instances, clients..."
              value={lazyParams.globalFilter}
              onChange={(e) => setLazyParams({ ...lazyParams, globalFilter: e.target.value, page: 1, first: 0 })}
            />
          </div>
          <div className="dd-toolbar-actions">
            <button className="dd-btn dd-btn-secondary" onClick={exportCSV}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Export
            </button>
          </div>
        </div>

        {/* Data Grid */}
        <div className="dd-table-container">
          <table className="dd-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('alarmName')}>Alarm Name <SortIcon field="alarmName" /></th>
                <th onClick={() => handleSort('metricName')}>Metric <SortIcon field="metricName" /></th>
                <th onClick={() => handleSort('state')}>Status <SortIcon field="state" /></th>
                <th>Threshold</th>
                <th>Environment</th>
                <th onClick={() => handleSort('clientId')}>Client <SortIcon field="clientId" /></th>
                <th>Instance ID</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="dd-loading-state">Loading infrastructure data...</td></tr>
              ) : alarms.length === 0 ? (
                <tr><td colSpan={8} className="dd-empty-state">No alarms found matching your criteria.</td></tr>
              ) : (
                alarms.map((alarm) => (
                  <tr key={alarm.id}>
                    <td className="font-semibold text-dark">{alarm.alarmName}</td>
                    <td className="text-muted">{alarm.metricName}</td>
                    <td>
                      <span className={`dd-badge dd-badge-${alarm.state === 'ALARM' ? 'danger' : 'success'}`}>
                        {alarm.state}
                      </span>
                    </td>
                    <td className="text-muted">{alarm.threshold}</td>
                    <td>
                      <span className="dd-badge dd-badge-env">
                        {ACCOUNT_NAME_MAP[alarm.awsAccountId] || 'PRODUCTION'}
                      </span>
                    </td>
                    <td className="text-muted">{alarm.clientId}</td>
                    <td className="font-mono text-xs">{alarm.instance}</td>
                    <td>
                      <div className="dd-action-group">
                        <button className="dd-icon-btn" onClick={() => handleOpenView(alarm)} title="View Specs">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        </button>
                        <button className="dd-icon-btn dd-text-danger" onClick={() => { setSelectedAlarm(alarm); setDeleteDialog(true); }} title="Delete">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="dd-pagination">
          <div className="dd-pagination-info">
            Showing {Math.min(lazyParams.first + 1, totalRecords)} to {Math.min(lazyParams.first + lazyParams.rows, totalRecords)} of {totalRecords} records
          </div>
          <div className="dd-pagination-controls">
            <select
              value={lazyParams.rows}
              onChange={(e) => setLazyParams({ ...lazyParams, rows: Number(e.target.value), page: 1, first: 0 })}
              className="dd-select"
            >
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
            <button
              disabled={lazyParams.page === 1}
              onClick={() => setLazyParams(p => ({ ...p, page: p.page - 1, first: p.first - p.rows }))}
              className="dd-btn-page"
            >
              Prev
            </button>
            <span className="dd-page-current">{lazyParams.page} / {totalPages || 1}</span>
            <button
              disabled={lazyParams.page >= totalPages}
              onClick={() => setLazyParams(p => ({ ...p, page: p.page + 1, first: p.first + p.rows }))}
              className="dd-btn-page"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* View Dialog */}
      {viewDialog && selectedAlarm && (
        <div className="dd-modal-overlay">
          <div className="dd-modal">
            <div className="dd-modal-header">
              <h3>Infrastructure Specs</h3>
              <button className="dd-close-btn" onClick={() => setViewDialog(false)}>&times;</button>
            </div>
            <div className="dd-modal-body">
              <div className="dd-spec-group">
                <label>Resource Identifier</label>
                <div className="dd-spec-value-large">{selectedAlarm.alarmName}</div>
              </div>
              <div className="dd-spec-grid">
                <div className="dd-spec-group">
                  <label>Metric</label>
                  <div className="dd-spec-value">{selectedAlarm.metricName}</div>
                </div>
                <div className="dd-spec-group">
                  <label>Status</label>
                  <div><span className={`dd-badge dd-badge-${selectedAlarm.state === 'ALARM' ? 'danger' : 'success'}`}>{selectedAlarm.state}</span></div>
                </div>
              </div>
              <div className="dd-spec-box">
                <label>Monitoring Target</label>
                <div className="dd-spec-row">
                  <span>Condition:</span>
                  <span className="font-mono">{selectedAlarm.threshold}</span>
                </div>
                <div className="dd-spec-row">
                  <span>Instance ID:</span>
                  <span className="font-mono text-blue">{selectedAlarm.instance}</span>
                </div>
              </div>
            </div>
            <div className="dd-modal-footer">
              <button className="dd-btn dd-btn-secondary" onClick={() => setViewDialog(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {deleteDialog && selectedAlarm && (
        <div className="dd-modal-overlay">
          <div className="dd-modal dd-modal-sm">
            <div className="dd-modal-body dd-modal-alert">
              <svg className="dd-alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              <div>
                <h3>Confirm Decommission</h3>
                <p>This will permanently delete the monitoring configuration for <strong>{selectedAlarm.alarmName}</strong>.</p>
              </div>
            </div>
            <div className="dd-modal-footer">
              <button className="dd-btn dd-btn-secondary" onClick={() => setDeleteDialog(false)}>Cancel</button>
              <button className="dd-btn dd-btn-danger" onClick={executeDelete}>Purge Alarm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};