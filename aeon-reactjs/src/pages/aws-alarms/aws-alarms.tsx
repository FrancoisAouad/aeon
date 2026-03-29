import React, { useState, useRef, useEffect } from 'react';
import {
  DataTable,
  DataTableStateEvent
} from 'primereact/datatable';
import { Column as ReactColumn } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Toast } from 'primereact/toast';
import { GridHeaderProps } from '../../global/global.interfaces';
import { getColorForAccount, AlarmsService } from './aws-alarms.service';
import { ACCOUNT_NAME_MAP } from './aws-alarms.config';

// Import local modernized styles
import './aws-alarms.css';

/**
 * @type DataTableSortOrderType
 * @description Manual type definition to satisfy PrimeReact's strict sorting requirements.
 */
type DataTableSortOrderType = 1 | -1 | 0 | null | undefined;

/**
 * @interface LazyTableState
 * @description Manages the state synchronization between the PrimeReact grid and the Aeon NestJS API.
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
 * @description Renders the search and utility controls above the main alarm grid.
 */
const GridHeader: React.FC<GridHeaderProps> = ({ globalFilter, setGlobalFilter, onExport }) => {
  return (
    <div className="flex justify-content-between align-items-center mb-4 search-container">
      <div className="flex gap-2">
        <Button
          icon="pi pi-upload"
          className="p-button-outlined p-button-secondary"
          tooltip="Export to CSV"
          onClick={onExport}
        />
      </div>

      <span className="p-input-icon-left" style={{ width: '450px' }}>
        <i className="pi pi-search" style={{ color: '#64748b' }} />
        <InputText
          type="search"
          onInput={(e) => setGlobalFilter((e.target as HTMLInputElement).value)}
          placeholder="Search by Alarm, Client, or Instance ID..."
          value={globalFilter || ''}
          className="w-full"
        />
      </span>
    </div>
  );
};

/**
 * @page AwsAlarmsPage
 * @description The primary monitoring console for Aeon. Provides real-time visibility 
 * into AWS CloudWatch alerts with server-side pagination and modern high-density styling.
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
    sortOrder: -1,
    filters: {},
    globalFilter: ''
  });

  const dt = useRef<DataTable<any>>(null);
  const toast = useRef<Toast>(null);

  /**
   * Effect: Triggers an API fetch whenever lazyParams (pagination/sorting/filtering) are mutated.
   */
  useEffect(() => {
    loadLazyData();
  }, [lazyParams]);

  /**
   * @function loadLazyData
   * @description Orchestrates the API request to the backend using current grid state.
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
        summary: 'Sync Failed',
        detail: 'Could not reach Aeon API. Verify server connectivity.'
      });
    } finally {
      setLoading(false);
    }
  };

  const onPage = (event: DataTableStateEvent) => {
    setLazyParams({ ...lazyParams, ...event, page: (event.page ?? 0) + 1 });
  };

  const onSort = (event: DataTableStateEvent) => {
    setLazyParams({ ...lazyParams, ...event });
  };

  const onFilter = (value: string) => {
    setLazyParams({ ...lazyParams, globalFilter: value, page: 1, first: 0 });
  };

  /**
   * @handler handleDelete
   * @description Executes hard delete of an alarm target via the backend repository.
   */
  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure? This action will purge all associated history.')) {
      try {
        await AlarmsService.delete(id);
        toast.current?.show({ severity: 'success', summary: 'Success', detail: 'Alarm decommissioned.' });
        loadLazyData();
      } catch (err) {
        toast.current?.show({ severity: 'error', summary: 'Error', detail: 'Deletion failed.' });
      }
    }
  };

  // --- Grid Render Templates ---

  const stateBodyTemplate = (rowData: any) => {
    const severityClass = rowData.state === 'ALARM' ? 'state-alarm' :
      rowData.state === 'OK' ? 'state-ok' : 'state-insufficient';
    return <span className={`aeon-tag ${severityClass}`}>{rowData.state}</span>;
  };

  const accountIdBodyTemplate = (rowData: any) => {
    const rawId = rowData.awsAccountId;
    const colorData = getColorForAccount(rawId);
    const friendlyName = ACCOUNT_NAME_MAP[rawId] || 'Production';
    return (
      <span className="aeon-tag" style={{ background: colorData.hex + '20', color: colorData.hex, borderColor: colorData.hex }}>
        {friendlyName}
      </span>
    );
  };

  const instanceBodyTemplate = (rowData: any) => (
    <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#64748b' }}>
      {rowData.instance}
    </span>
  );

  const actionTemplate = (rowData: any) => (
    <div className="action-btn-group flex gap-2 justify-content-center">
      <Button
        icon="pi pi-history"
        rounded text
        severity="secondary"
        tooltip="Audit Trail"
      />
      <Button
        icon="pi pi-trash"
        rounded text
        severity="danger"
        tooltip="Delete"
        onClick={() => handleDelete(rowData.id)}
      />
    </div>
  );

  return (
    <div className="aeon-grid-container p-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      <Toast ref={toast} />

      <div className="surface-card p-4 shadow-1 border-round-xl" style={{ backgroundColor: '#ffffff' }}>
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
          rowsPerPageOptions={[10, 20, 50, 100]}
          className="p-datatable-sm mt-2"
          dataKey="id"
          rowHover
          tableStyle={{ minWidth: '70rem' }}
          removableSort
        >
          <ReactColumn field="alarmName" header="Alarm Name" sortable className="font-semibold" />
          <ReactColumn field="metricName" header="Metric" sortable />
          <ReactColumn field="state" header="Status" sortable body={stateBodyTemplate} style={{ width: '10%' }} />
          <ReactColumn field="threshold" header="Threshold" />
          <ReactColumn field="awsAccountId" header="Environment" body={accountIdBodyTemplate} sortable />
          <ReactColumn field="clientId" header="Client" sortable />
          <ReactColumn field="instance" header="Instance ID" body={instanceBodyTemplate} />
          <ReactColumn
            header="Actions"
            body={actionTemplate}
            style={{ width: '100px', textAlign: 'center' }}
          />
        </DataTable>
      </div>
    </div>
  );
};