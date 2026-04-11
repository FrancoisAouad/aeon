import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Search, Download, Eye, Trash2, ChevronLeft, ChevronRight, X, AlertTriangle } from 'lucide-react';
import { AlarmsService } from './aws-alarms.service';
import { EToastType } from '../../global/global.enums';
import { showToast } from '../../utils/common-utils';
import './aws-alarms.scss';
//TODO: Make table not scrollable and add filtering
// ─── Config ───────────────────────────────────────────────────────────────────
const ACCOUNT_MAP: Record<string, string> = {
  '123456789012': 'Production',
  '987654321098': 'Development',
  '112233445566': 'Staging',
  '334455667788': 'SigmaIO-Prod',
};

const ENV_COLORS = [
  { bg: '#eef2ff', text: '#6366f1' },
  { bg: '#f0fdf4', text: '#10b981' },
  { bg: '#fffbeb', text: '#d97706' },
  { bg: '#fdf2f8', text: '#db2777' },
];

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
  sortField: 'createdAt',
  sortOrder: -1,
  search: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDate = (dateStr: string) => {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr));
};

const getEnvColor = (accountId: string) => {
  const idx = accountId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % ENV_COLORS.length;
  return ENV_COLORS[idx];
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const StateBadge = memo<{ state: string }>(({ state }) => (
  <span className={`badge ${state === 'ALARM' ? 'badge--danger' : state === 'OK' ? 'badge--success' : 'badge--warning'}`}>
    {state}
  </span>
));
StateBadge.displayName = 'StateBadge';

const EnvBadge = memo<{ accountId: string }>(({ accountId }) => {
  const name = ACCOUNT_MAP[accountId] || accountId;
  const color = getEnvColor(accountId);
  return (
    <span className="badge badge--env" style={{ background: color.bg, color: color.text }}>
      {name}
    </span>
  );
});
EnvBadge.displayName = 'EnvBadge';

const SortHeader = memo<{ label: string; field: string; active: string; order: SortOrder; onSort: (f: string) => void }>(
  ({ label, field, active, order, onSort }) => (
    <th className="alarms-table__head alarms-table__head--sortable" onClick={() => onSort(field)}>
      <span>{label}</span>
      <span className={`sort-icon ${active === field ? 'sort-icon--active' : ''}`}>
        {active === field ? (order === 1 ? '↑' : '↓') : '↕'}
      </span>
    </th>
  ),
);
SortHeader.displayName = 'SortHeader';

const TableSkeleton = memo(() => (
  <tbody>
    {Array.from({ length: 5 }, (_, i) => (
      <tr key={i}>
        {Array.from({ length: 5 }, (_, j) => (
          <td key={j} className="alarms-table__cell">
            <div className="skeleton-line" style={{ width: `${50 + Math.random() * 40}%`, animationDelay: `${(i * 5 + j) * 40}ms` }} />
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
      <td colSpan={5} className="alarms-table__empty">
        <div className="alarms-empty">
          <AlertTriangle size={24} />
          <p>No matching alarms found</p>
        </div>
      </td>
    </tr>
  </tbody>
));
EmptyState.displayName = 'EmptyState';

// ─── Detail Modal ─────────────────────────────────────────────────────────────
const DetailModal = memo<{ alarm: any; onClose: () => void }>(({ alarm, onClose }) => {
  const fields = useMemo(
    () => [
      { label: 'Metric Name', value: alarm.metricName },
      { label: 'Threshold', value: alarm.threshold, mono: true },
      { label: 'Client / Tenant', value: alarm.clientId },
      { label: 'Target Instance', value: alarm.instance, mono: true },
      { label: 'Created', value: formatDate(alarm.createdAt) },
      { label: 'Last Updated', value: formatDate(alarm.lastUpdated) },
    ],
    [alarm],
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--lg" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Alarm details">
        <div className="modal__header">
          <div className="modal__header-content">
            <h2 className="modal__title">{alarm.alarmName}</h2>
            <div className="modal__badges">
              <StateBadge state={alarm.state} />
              <span className="badge badge--info">{alarm.status}</span>
              <EnvBadge accountId={alarm.awsAccountId} />
            </div>
            <span className="modal__id">{alarm.id}</span>
          </div>
          <button className="modal__close" onClick={onClose} type="button" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal__body">
          <div className="detail-grid">
            {fields.map((f) => (
              <div key={f.label} className="detail-grid__item">
                <span className="detail-grid__label">{f.label}</span>
                <span className={`detail-grid__value ${f.mono ? 'detail-grid__value--mono' : ''}`}>
                  {f.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
DetailModal.displayName = 'DetailModal';

// ─── Delete Modal ─────────────────────────────────────────────────────────────
const DeleteModal = memo<{ alarm: any; onClose: () => void; onConfirm: () => void }>(
  ({ alarm, onClose, onConfirm }) => (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--sm" onClick={(e) => e.stopPropagation()} role="alertdialog">
        <div className="modal__body modal__body--centered">
          <div className="modal__warning-icon">
            <AlertTriangle size={24} />
          </div>
          <h3 className="modal__confirm-title">Delete Alarm</h3>
          <p className="modal__confirm-text">
            Are you sure you want to permanently delete <strong>{alarm.alarmName}</strong>? This action cannot be reversed.
          </p>
        </div>
        <div className="modal__footer">
          <button className="btn btn--ghost" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="btn btn--danger" onClick={onConfirm} type="button">
            Delete Alarm
          </button>
        </div>
      </div>
    </div>
  ),
);
DeleteModal.displayName = 'DeleteModal';

// ─── Alarms Page ──────────────────────────────────────────────────────────────
export const AwsAlarmsPage: React.FC = () => {
  const [alarms, setAlarms] = useState<any[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useState<LazyState>(INITIAL_STATE);
  const [viewAlarm, setViewAlarm] = useState<any | null>(null);
  const [deleteAlarm, setDeleteAlarm] = useState<any | null>(null);

  const totalPages = useMemo(() => Math.ceil(totalRecords / params.rows), [totalRecords, params.rows]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await AlarmsService.getAll({
        page: params.page,
        limit: params.rows,
        search: params.search,
        sortBy: params.sortField,
        sort: params.sortOrder === 1 ? 'asc' : 'desc',
      });
      setAlarms(result.data);
      setTotalRecords(result.meta.total);
    } catch {
      showToast(EToastType.ERROR, 'Failed to load alarms.');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSort = useCallback(
    (field: string) => {
      setParams((prev) => ({
        ...prev,
        sortField: field,
        sortOrder: prev.sortField === field && prev.sortOrder === 1 ? -1 : 1,
      }));
    },
    [],
  );

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setParams((prev) => ({ ...prev, search: e.target.value, page: 1, first: 0 }));
  }, []);

  const handleRowsChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setParams((prev) => ({ ...prev, rows: Number(e.target.value), page: 1, first: 0 }));
  }, []);

  const handlePrev = useCallback(() => {
    setParams((prev) => ({ ...prev, page: prev.page - 1, first: prev.first - prev.rows }));
  }, []);

  const handleNext = useCallback(() => {
    setParams((prev) => ({ ...prev, page: prev.page + 1, first: prev.first + prev.rows }));
  }, []);

  const handleOpenView = useCallback(async (alarm: any) => {
    try {
      const response = await AlarmsService.getOne(alarm.id);
      setViewAlarm(response.result?.data || response.data || response);
    } catch {
      showToast(EToastType.ERROR, 'Failed to load alarm details.');
    }
  }, []);

  const handleDelete = useCallback(async () => {
    if (!deleteAlarm) return;
    try {
      await AlarmsService.delete(deleteAlarm.id);
      setDeleteAlarm(null);
      showToast(EToastType.SUCCESS, 'Alarm deleted successfully.');
      loadData();
    } catch {
      showToast(EToastType.ERROR, 'Failed to delete alarm.');
    }
  }, [deleteAlarm, loadData]);

  const handleExport = useCallback(() => {
    const headers = ['Alarm Name', 'Metric', 'State', 'Threshold', 'Environment', 'Client', 'Instance'];
    const rows = alarms.map((a) =>
      [a.alarmName, a.metricName, a.state, a.threshold, ACCOUNT_MAP[a.awsAccountId] || 'Unknown', a.clientId, a.instance]
        .map((v) => `"${v}"`)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alarms.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, [alarms]);

  return (
    <div className="alarms-page">
      <header className="alarms-page__topbar">
        <div>
          <h1 className="alarms-page__title">CloudWatch Alarms</h1>
          <p className="alarms-page__subtitle">
            {totalRecords > 0 ? `${totalRecords.toLocaleString()} alarms` : 'No alarms'} across all environments
          </p>
        </div>
      </header>

      <div className="alarms-card">
        {/* Toolbar */}
        <div className="alarms-toolbar">
          <div className="alarms-search">
            <Search size={15} className="alarms-search__icon" />
            <input
              className="alarms-search__input"
              type="text"
              placeholder="Search alarms..."
              value={params.search}
              onChange={handleSearch}
            />
          </div>
          <button className="btn btn--ghost" onClick={handleExport} type="button">
            <Download size={15} />
            Export CSV
          </button>
        </div>

        {/* Table */}
        <div className="alarms-table-wrap">
          <table className="alarms-table">
            <thead>
              <tr>
                <SortHeader label="Alarm Name" field="alarmName" active={params.sortField} order={params.sortOrder} onSort={handleSort} />
                <SortHeader label="State" field="state" active={params.sortField} order={params.sortOrder} onSort={handleSort} />
                <th className="alarms-table__head">Environment</th>
                <th className="alarms-table__head">Instance ID</th>
                <th className="alarms-table__head alarms-table__head--right">Actions</th>
              </tr>
            </thead>

            {loading ? (
              <TableSkeleton />
            ) : alarms.length === 0 ? (
              <EmptyState />
            ) : (
              <tbody>
                {alarms.map((alarm) => (
                  <tr key={alarm.id} className="alarms-table__row">
                    <td className="alarms-table__cell alarms-table__cell--name">{alarm.alarmName}</td>
                    <td className="alarms-table__cell">
                      <StateBadge state={alarm.state} />
                    </td>
                    <td className="alarms-table__cell">
                      <EnvBadge accountId={alarm.awsAccountId} />
                    </td>
                    <td className="alarms-table__cell alarms-table__cell--mono">{alarm.instance}</td>
                    <td className="alarms-table__cell alarms-table__cell--actions">
                      <button
                        className="icon-btn"
                        onClick={() => handleOpenView(alarm)}
                        type="button"
                        aria-label="View details"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        className="icon-btn icon-btn--danger"
                        onClick={() => setDeleteAlarm(alarm)}
                        type="button"
                        aria-label="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>

        {/* Pagination */}
        <div className="alarms-pagination">
          <span className="alarms-pagination__info">
            {totalRecords === 0
              ? '0 records'
              : `${Math.min(params.first + 1, totalRecords)}–${Math.min(params.first + params.rows, totalRecords)} of ${totalRecords.toLocaleString()}`}
          </span>
          <div className="alarms-pagination__controls">
            <select className="alarms-pagination__select" value={params.rows} onChange={handleRowsChange}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <div className="alarms-pagination__btns">
              <button disabled={params.page === 1} onClick={handlePrev} type="button" aria-label="Previous page">
                <ChevronLeft size={14} />
              </button>
              <span className="alarms-pagination__page">{params.page}</span>
              <button disabled={params.page >= totalPages || totalRecords === 0} onClick={handleNext} type="button" aria-label="Next page">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {viewAlarm && <DetailModal alarm={viewAlarm} onClose={() => setViewAlarm(null)} />}
      {deleteAlarm && <DeleteModal alarm={deleteAlarm} onClose={() => setDeleteAlarm(null)} onConfirm={handleDelete} />}
    </div>
  );
};