import React, { useState, useRef, useEffect } from 'react';
import { DataTable, DataTableStateEvent } from 'primereact/datatable';
import { Column as ReactColumn } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { AlarmsService } from './aws-alarms.service';
import { ACCOUNT_NAME_MAP } from './aws-alarms.config';

import './aws-alarms.css';

type DataTableSortOrderType = 1 | -1 | 0 | null | undefined;

interface LazyTableState {
  first: number;
  rows: number;
  page: number;
  sortField: string;
  sortOrder: DataTableSortOrderType;
  globalFilter: string;
}

export const AwsAlarmsPage = () => {
  const [loading, setLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const [alarms, setAlarms] = useState<any[]>([]);
  const [lazyParams, setLazyParams] = useState<LazyTableState>({
    first: 0, rows: 10, page: 1, sortField: 'createdAt', sortOrder: -1, globalFilter: ''
  });

  const dt = useRef<DataTable<any>>(null);
  const toast = useRef<Toast>(null);

  useEffect(() => { loadLazyData(); }, [lazyParams]);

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
    } catch (e) {
      toast.current?.show({ severity: 'error', summary: 'Connection Error', detail: 'Aeon Backend unreachable.' });
    } finally { setLoading(false); }
  };

  const onFilter = (e: React.FormEvent<HTMLInputElement>) => {
    setLazyParams(prev => ({ ...prev, globalFilter: e.currentTarget.value, page: 1, first: 0 }));
  };

  // --- Grid Templates ---
  const stateBodyTemplate = (rowData: any) => (
    <Tag
      value={rowData.state}
      severity={rowData.state === 'ALARM' ? 'danger' : 'success'}
      className="aeon-pill"
    />
  );

  const envBodyTemplate = (rowData: any) => (
    <span className="aeon-pill" style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #dbeafe' }}>
      {ACCOUNT_NAME_MAP[rowData.awsAccountId] || 'PRODUCTION'}
    </span>
  );

  const actionTemplate = (rowData: any) => (
    <div className="flex justify-content-center gap-1">
      <Button icon="pi pi-edit" tooltip="View" />
      <Button icon="pi pi-trash" tooltip="Delete" onClick={() => { }} />
    </div>
  );

  return (
    <div className="aeon-grid-container">
      <Toast ref={toast} />

      {/* 🟢 REFINED CONTROL BAR */}
      <div className="aeon-toolbar">
        <div className="aeon-search-wrapper">
          <i className="pi pi-search" />
          <InputText
            className="aeon-search-input"
            // placeholder="Search by name, client, or instance..."
            onInput={onFilter}
            value={lazyParams.globalFilter}
          />
        </div>

        <div className="flex gap-2">
          <Button
            icon="pi pi-upload"
            label="Export"
            // className="p-button-text p-button-secondary text-sm font-semibold"
            onClick={() => dt.current?.exportCSV()}
          />
        </div>
      </div>

      <DataTable
        ref={dt}
        value={alarms}
        lazy
        paginator
        first={lazyParams.first}
        rows={lazyParams.rows}
        totalRecords={totalRecords}
        onPage={(e) => setLazyParams(prev => ({ ...prev, ...e, page: (e.page ?? 0) + 1 }))}
        onSort={(e) => setLazyParams(prev => ({ ...prev, ...e }))}
        sortField={lazyParams.sortField}
        sortOrder={lazyParams.sortOrder}
        loading={loading}
        rowsPerPageOptions={[10, 20, 50]}
        className="p-datatable-sm"
        dataKey="id"
        rowHover
      >
        <ReactColumn field="alarmName" header="ALARM NAME" sortable className="font-semibold" />
        <ReactColumn field="metricName" header="METRIC" sortable />
        <ReactColumn field="state" header="STATUS" body={stateBodyTemplate} sortable style={{ width: '8rem' }} />
        <ReactColumn field="threshold" header="THRESHOLD" />
        <ReactColumn field="awsAccountId" header="ENVIRONMENT" body={envBodyTemplate} />
        <ReactColumn field="clientId" header="CLIENT" sortable />
        <ReactColumn field="instance" header="INSTANCE ID" className="font-mono text-xs text-blue-500" />
        <ReactColumn header="Actions" body={actionTemplate} style={{ width: '100px' }} />
      </DataTable>
    </div>
  );
};