import React, { useState, useEffect, useRef } from 'react';
import { Toast } from 'primereact/toast';
import 'react-toastify/dist/ReactToastify.css';
import { AlarmsService } from './aws-alarms.service';
import './aws-alarms.css';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';

// --- Configuration & Maps ---
export const ACCOUNT_NAME_MAP: Record<string, string> = {
  '123456789012': 'Production',
  '987654321098': 'Development',
  '112233445566': 'Staging',
  '334455667788': 'SigmaIO-Prod',
};

export const SOFT_COLORS = [
  { name: 'Baby Blue', hex: '#A8DDFD', text: '#004A77' },
  { name: 'Soft Purple', hex: '#D2B9F4', text: '#4A2B7D' },
  { name: 'Soft Pink', hex: '#FFC8DD', text: '#7D1A43' },
  { name: 'Soft Teal', hex: '#A0E6C5', text: '#155D3A' },
];

type SortOrder = 1 | -1;

interface LazyTableState {
  first: number; rows: number; page: number;
  sortField: string; sortOrder: SortOrder; globalFilter: string;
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

  const toast = useRef<Toast>(null);

  useEffect(() => { loadLazyData(); }, [lazyParams]);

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
      showToast(EToastType.ERROR, 'Connection Failed');
      // toast.current?.show({ severity: 'error', summary: 'Connection Failed', detail: 'Unable to sync with infrastructure data.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: string) => {
    const isAsc = lazyParams.sortField === field && lazyParams.sortOrder === 1;
    setLazyParams(prev => ({ ...prev, sortField: field, sortOrder: isAsc ? -1 : 1 }));
  };

  const handleOpenView = async (alarm: any) => {
    try {
      const response = await AlarmsService.getOne(alarm.id);
      setSelectedAlarm(response.result?.data || response.data || response);
      setViewDialog(true);
    } catch (e) {
      showToast(EToastType.ERROR, 'Failed to load full alarm specifications.');
      // toast.current?.show({ severity: 'error', summary: 'Retrieval Error', detail: 'Failed to load full alarm specifications.' });
    }
  };

  const executeDelete = async () => {
    try {
      await AlarmsService.delete(selectedAlarm.id);
      setDeleteDialog(false);

      showToast(EToastType.SUCCESS, 'Alarm successfully deleted.');
      // toast.current?.show({ severity: 'success', summary: 'Decommissioned', detail: 'Alarm successfully purged from the system.' });
      loadLazyData();
    } catch (e) {
      showToast(EToastType.ERROR, 'An error occurred while attempting to delete.');
    }
  };

  const exportCSV = () => {
    const headers = ['Alarm Name', 'Metric', 'Status', 'Threshold', 'Environment', 'Client', 'Instance ID'];
    const csvRows = alarms.map(a => [
      a.alarmName, a.metricName, a.state, a.threshold,
      ACCOUNT_NAME_MAP[a.awsAccountId] || 'Unknown', a.clientId, a.instance
    ].map(val => `"${val}"`).join(','));

    const blob = new Blob([[headers.join(','), ...csvRows].join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'infrastructure_alarms.csv';
    a.click();
  };

  const totalPages = Math.ceil(totalRecords / lazyParams.rows);

  const SortIcon = ({ field }: { field: string }) => {
    if (lazyParams.sortField !== field) return <span className="m-sort-icon inactive">↕</span>;
    return <span className="m-sort-icon active">{lazyParams.sortOrder === 1 ? '↑' : '↓'}</span>;
  };

  const EnvBadge = ({ accountId }: { accountId: string }) => {
    const name = ACCOUNT_NAME_MAP[accountId] || accountId;
    const colorIndex = accountId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % SOFT_COLORS.length;
    const color = SOFT_COLORS[colorIndex];
    return (
      <span className="m-badge-env" style={{ backgroundColor: color.hex, color: color.text }}>
        {name}
      </span>
    );
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(new Date(dateStr));
  };

  return (
    <div className="m-layout">
      <Toast ref={toast} position="bottom-right" />

      <div className="m-card">
        {/* --- Header / Toolbar --- */}
        <div className="m-toolbar">
          <div className="m-search-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              placeholder="Search..."
              value={lazyParams.globalFilter}
              onChange={(e) => setLazyParams({ ...lazyParams, globalFilter: e.target.value, page: 1, first: 0 })}
            />
          </div>
          <button className="m-btn m-btn-ghost" onClick={exportCSV}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Export CSV
          </button>
        </div>

        {/* --- Data Grid --- */}
        <div className="m-table-container">
          <table className="m-table">
            <thead>
              <tr>
                <th style={{ width: '35%' }} onClick={() => handleSort('alarmName')}>Alarm Name <SortIcon field="alarmName" /></th>
                <th style={{ width: '15%' }} onClick={() => handleSort('state')}>State <SortIcon field="state" /></th>
                <th style={{ width: '15%' }}>Environment</th>
                <th style={{ width: '25%' }}>Instance ID</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="m-empty-state">Loading telemetry...</td></tr>
              ) : alarms.length === 0 ? (
                <tr><td colSpan={5} className="m-empty-state">No matching alarms found.</td></tr>
              ) : (
                alarms.map((alarm) => (
                  <tr key={alarm.id}>
                    <td className="font-medium text-main">{alarm.alarmName}</td>
                    <td>
                      <span className={`m-badge m-badge-${alarm.state === 'ALARM' ? 'danger' : 'success'}`}>
                        {alarm.state}
                      </span>
                    </td>
                    <td><EnvBadge accountId={alarm.awsAccountId} /></td>
                    <td className="font-mono text-xs">{alarm.instance}</td>
                    <td>
                      <div className="m-actions">
                        <button className="m-icon-btn" onClick={() => handleOpenView(alarm)} title="View Detail">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        </button>
                        <button className="m-icon-btn danger" onClick={() => { setSelectedAlarm(alarm); setDeleteDialog(true); }} title="Delete">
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

        {/* --- Pagination --- */}
        <div className="m-pagination">
          <span className="m-page-info">
            {totalRecords === 0 ? '0 records' : `${Math.min(lazyParams.first + 1, totalRecords)}–${Math.min(lazyParams.first + lazyParams.rows, totalRecords)} of ${totalRecords}`}
          </span>
          <div className="m-page-controls">
            <select
              value={lazyParams.rows}
              onChange={(e) => setLazyParams({ ...lazyParams, rows: Number(e.target.value), page: 1, first: 0 })}
            >
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
            <div className="m-btn-group">
              <button disabled={lazyParams.page === 1} onClick={() => setLazyParams(p => ({ ...p, page: p.page - 1, first: p.first - p.rows }))}>Prev</button>
              <button disabled={lazyParams.page >= totalPages || totalRecords === 0} onClick={() => setLazyParams(p => ({ ...p, page: p.page + 1, first: p.first + p.rows }))}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {/* --- View Dialog (MODERNIZED UI) --- */}
      {viewDialog && selectedAlarm && (
        <div className="m-modal-backdrop">
          <div className="m-modal m-modal-lg">

            {/* 🔴 FIXED: Header with integrated Badges */}
            <div className="m-modal-header border-b">
              <div className="flex-col" style={{ gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0 }}>{selectedAlarm.alarmName}</h2>
                  {/* Badges immediately follow the title */}
                  <span className={`m-badge m-badge-${selectedAlarm.state === 'ALARM' ? 'danger' : 'success'}`}>
                    {selectedAlarm.state}
                  </span>
                  <span className="m-badge m-badge-neutral">{selectedAlarm.status}</span>
                  <EnvBadge accountId={selectedAlarm.awsAccountId} />
                </div>
                <span className="font-mono text-xs text-subtle">{selectedAlarm.id}</span>
              </div>
              <button className="m-close-btn" onClick={() => setViewDialog(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            {/* Main Specs Grid (Severity Removed) */}
            <div className="m-modal-body pt-5 pb-5">
              <div className="m-info-container">
                <div className="m-info-grid">

                  <div className="m-info-item">
                    <span className="m-info-label">Metric Name</span>
                    <span className="m-info-value">{selectedAlarm.metricName}</span>
                  </div>

                  <div className="m-info-item">
                    <span className="m-info-label">Threshold Condition</span>
                    <span className="m-info-value font-mono">{selectedAlarm.threshold}</span>
                  </div>

                  <div className="m-info-item">
                    <span className="m-info-label">Client / Tenant</span>
                    <span className="m-info-value">{selectedAlarm.clientId}</span>
                  </div>

                  <div className="m-info-item">
                    <span className="m-info-label">Target Instance</span>
                    <span className="m-info-value font-mono text-primary">{selectedAlarm.instance}</span>
                  </div>

                  <div className="m-info-item">
                    <span className="m-info-label">Created At</span>
                    <span className="m-info-value text-sm">{formatDate(selectedAlarm.createdAt)}</span>
                  </div>

                  <div className="m-info-item">
                    <span className="m-info-label">Last Updated</span>
                    <span className="m-info-value text-sm">{formatDate(selectedAlarm.lastUpdated)}</span>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* --- Delete Dialog --- */}
      {deleteDialog && selectedAlarm && (
        <div className="m-modal-backdrop">
          <div className="m-modal m-modal-sm">
            <div className="m-modal-body pt-4 text-center">
              <div className="m-warning-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              </div>
              <h3 className="mt-4 mb-2">Delete Component</h3>
              <p className="text-subtle text-sm line-height-tight">
                Are you sure you want to permanently delete <strong>{selectedAlarm.alarmName}</strong>? This action cannot be reversed.
              </p>
            </div>
            <div className="m-modal-footer dual-buttons">
              <button className="m-btn m-btn-ghost w-full" onClick={() => setDeleteDialog(false)}>Cancel</button>
              <button className="m-btn m-btn-danger w-full" onClick={executeDelete}>Delete Alarm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};