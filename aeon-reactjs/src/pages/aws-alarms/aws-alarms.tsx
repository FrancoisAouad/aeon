import React, { useState, useRef, useEffect } from 'react';
import {
  DataTable,
  DataTableStateEvent
} from 'primereact/datatable';
import { Column as ReactColumn } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { GridHeaderProps } from '../../global/global.interfaces';
import { getColorForAccount, AlarmsService } from './aws-alarms.service';
import { ACCOUNT_NAME_MAP } from './aws-alarms.config';

/**
 * Manual Type Definition to resolve "no exported member" error.
 * PrimeReact expects specifically these values for sorting.
 */
type DataTableSortOrderType = 1 | -1 | 0 | null | undefined;

/**
 * @interface LazyTableState
 * @description State contract for managing PrimeReact Lazy Loading & Aeon API synchronization.
 */
interface LazyTableState {
  first: number;
  rows: number;
  page: number;
  sortField: string;
  sortOrder: DataTableSortOrderType;
  filters: any;
  globalFilter: string;
}

/**
 * @component GridHeader
 * @description Search and Export controls for the Alarms dashboard.
 */
const GridHeader: React.FC<GridHeaderProps> = ({ globalFilter, setGlobalFilter, onExport }) => {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        whiteSpace: 'nowrap',
      }}
    >
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <Button
          icon="pi pi-upload"
          className="p-button-help"
          tooltip="Export to CSV"
          onClick={onExport}
        />
      </div>

      <span className="p-input-icon-left" style={{ marginLeft: 'auto', width: '450px' }}>
        <i className="pi pi-search" />
        <InputText
          type="search"
          onInput={(e) => setGlobalFilter((e.target as HTMLInputElement).value)}
          placeholder="Search Alarms, Clients, or Instances..."
          value={globalFilter || ''}
          style={{ width: '100%' }}
        />
      </span>
    </div>
  );
};

/**
 * @page AwsAlarmsPage
 * @description The central monitoring hub for the Aeon project. 
 * Features lazy-loaded pagination, server-side sorting, and real-time infrastructure status.
 */
export const AwsAlarmsPage = () => {
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [alarms, setAlarms] = useState<any[]>([]);

  const [lazyParams, setLazyParams] = useState<LazyTableState>({
    first: 0,
    rows: 10,
    page: 1,
    sortField: 'createdAt',
    sortOrder: -1, // Default to Newest First
    filters: {},
    globalFilter: ''
  });

  const dt = useRef<DataTable<any>>(null);
  const toast = useRef<Toast>(null);

  /**
   * Effect hook to synchronize UI state with the backend.
   */
  useEffect(() => {
    loadLazyData();
  }, [lazyParams]);

  /**
   * @function loadLazyData
   * @description Fetches data from the AlarmsService based on current grid parameters.
   */
  const loadLazyData = async () => {
    setLoading(true);
    try {
      const query = {
        page: lazyParams.page,
        limit: lazyParams.rows,
        search: lazyParams.globalFilter,
        sortBy: lazyParams.sortField,
        sort: lazyParams.sortOrder === 1 ? 'asc' : 'desc'
      };

      const result = await AlarmsService.getAll(query);

      setAlarms(result.data);
      setTotalRecords(result.meta.total);
    } catch (error) {
      toast.current?.show({
        severity: 'error',
        summary: 'Connection Error',
        detail: 'The Aeon Backend is unreachable. Check your VPN or local server status.'
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * @handler onPage - Updates page and first-row index for lazy loading.
   */
  const onPage = (event: DataTableStateEvent) => {
    setLazyParams({
      ...lazyParams,
      ...event,
      page: (event.page ?? 0) + 1
    });
  };

  /**
   * @handler onSort - Triggers server-side sorting.
   */
  const onSort = (event: DataTableStateEvent) => {
    setLazyParams({ ...lazyParams, ...event });
  };

  /**
   * @handler onFilter - Triggers server-side search and resets to first page.
   */
  const onFilter = (value: string) => {
    setLazyParams({ ...lazyParams, globalFilter: value, page: 1, first: 0 });
  };

  /**
   * @handler handleDelete - CRUD operation to remove an infrastructure target.
   */
  const handleDelete = async (id: string) => {
    if (window.confirm('Warning: This will permanently stop monitoring this instance. Continue?')) {
      try {
        await AlarmsService.delete(id);
        toast.current?.show({
          severity: 'success',
          summary: 'Deleted',
          detail: 'Alarm successfully removed from Aeon database.'
        });
        loadLazyData();
      } catch (err) {
        toast.current?.show({
          severity: 'error',
          summary: 'Delete Error',
          detail: 'Failed to remove alarm. Verification of permissions required.'
        });
      }
    }
  };

  // --- Grid Column Templates ---

  const stateBodyTemplate = (rowData: any) => (
    <Tag
      value={rowData.state}
      severity={rowData.state === 'ALARM' ? 'danger' : rowData.state === 'OK' ? 'success' : 'warning'}
      style={{ fontWeight: 'bold' }}
    />
  );

  const accountIdBodyTemplate = (rowData: any) => {
    const rawId = rowData.awsAccountId;
    const colorData = getColorForAccount(rawId);
    const friendlyName = ACCOUNT_NAME_MAP[rawId] || rawId;
    return (
      <Tag
        value={friendlyName}
        style={{ backgroundColor: colorData.hex, color: '#333', fontWeight: 'bold' }}
      />
    );
  };

  const actionTemplate = (rowData: any) => (
    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <Button
        icon="pi pi-history"
        rounded text
        severity="secondary"
        tooltip="View Audit Trail"
      />
      <Button
        icon="pi pi-trash"
        rounded text
        severity="danger"
        tooltip="Purge Alarm"
        onClick={() => handleDelete(rowData.id)}
      />
    </div>
  );

  return (
    <div className="card" style={{ padding: '2rem' }}>
      <Toast ref={toast} />

      <div className="surface-card p-4 shadow-2 border-round" style={{ background: '#fff' }}>
        <GridHeader
          globalFilter={lazyParams.globalFilter}
          setGlobalFilter={onFilter}
          onExport={() => dt.current?.exportCSV()}
        />

        <DataTable
          ref={dt}
          value={alarms}
          lazy
          paginator
          first={lazyParams.first}
          rows={lazyParams.rows}
          totalRecords={totalRecords}
          onPage={onPage}
          onSort={onSort}
          sortField={lazyParams.sortField}
          sortOrder={lazyParams.sortOrder}
          loading={loading}
          rowsPerPageOptions={[5, 10, 20, 50, 100]}
          emptyMessage="No alarms monitored under these criteria."
          dataKey="id"
          rowHover
          tableStyle={{ minWidth: '60rem' }}
        >
          <ReactColumn field="alarmName" header="Alarm Name" sortable />
          <ReactColumn field="metricName" header="Metric" sortable />
          <ReactColumn field="state" header="State" sortable body={stateBodyTemplate} />
          <ReactColumn field="threshold" header="Threshold" sortable />
          <ReactColumn field="awsAccountId" header="AWS Account" sortable body={accountIdBodyTemplate} />
          <ReactColumn field="clientId" header="Client" sortable />
          <ReactColumn field="instance" header="Instance ID" sortable />
          <ReactColumn
            header="Actions"
            body={actionTemplate}
            style={{ width: '8rem', textAlign: 'center' }}
          />
        </DataTable>
      </div>
    </div>
  );
};