import React, { useState, useRef, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column as ReactColumn } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { AlarmData, GridHeaderProps } from '../../global/global.interfaces';
import { getColorForAccount } from './aws-alarms.service';
import { ACCOUNT_NAME_MAP, MOCK_ALARM_DATA } from './aws-alarms.config';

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
        <Button icon="pi pi-upload" className="p-button-help" onClick={onExport} />
      </div>

      <span className="p-input-icon-left" style={{ marginLeft: 'auto', width: '450px' }}>
        <InputText
          type="search"
          onInput={(e) => setGlobalFilter((e.target as HTMLInputElement).value)}
          placeholder="Search..."
          value={globalFilter || ''}
        />
      </span>
    </div>
  );
};

export const AwsAlarmsPage = () => {
  const [data, setData] = useState<AlarmData[]>([]);
  const [globalFilter, setGlobalFilter] = useState<string | null>(null);

  const dt = useRef<DataTable<AlarmData[]>>(null);
  const toast = useRef(null);

  useEffect(() => {
    setData(MOCK_ALARM_DATA);
  }, []);

  const exportCSV = () => {
    dt.current?.exportCSV();
  };

  const getStateSeverity = (stateValue: string) => {
    switch (stateValue) {
      case 'ALARM':
        return 'danger';
      case 'OK':
        return 'success';
      case 'INSUFFICIENT_DATA':
        return 'warning';
      default:
        return 'info';
    }
  };

  const stateBodyTemplate = (rowData: AlarmData) => {
    return <Tag value={rowData.stateValue} severity={getStateSeverity(rowData.stateValue)} style={{ fontWeight: 'bold' }} />;
  };

  const accountIdBodyTemplate = (rowData: AlarmData) => {
    const rawId = rowData.accountId;
    const colorData = getColorForAccount(rawId);
    const friendlyName: any = ACCOUNT_NAME_MAP[rawId] || rawId;
    return (
      <Tag
        value={friendlyName}
        style={{
          backgroundColor: colorData.hex,
          color: '#333',
          fontWeight: 'bold',
        }}
      />
    );
  };

  const viewActionTemplate = (rowData: AlarmData) => {
    return <Button icon="pi pi-eye" rounded text severity="secondary" aria-label="View" />;
  };

  return (
    <div className="card" style={{ padding: '2rem' }}>
      <Toast ref={toast} />

      <div className="surface-card p-4 shadow-2 border-round" style={{ background: '#fff', borderRadius: '8px', padding: '1.5rem' }}>
        <GridHeader globalFilter={globalFilter} setGlobalFilter={setGlobalFilter} onExport={exportCSV} />

        <DataTable<AlarmData[]>
          ref={dt}
          value={data}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 20]}
          globalFilter={globalFilter}
          emptyMessage="No alarms found."
          dataKey="alarmName"
          showGridlines={false}
          rowHover
          tableStyle={{ minWidth: '50rem' }}
        >
          <ReactColumn field="alarmName" header="Alarm Name" sortable></ReactColumn>
          <ReactColumn field="metricName" header="Metric" sortable></ReactColumn>
          <ReactColumn field="stateValue" header="State" sortable body={stateBodyTemplate}></ReactColumn>
          <ReactColumn field="threshold" header="Threshold" sortable></ReactColumn>
          <ReactColumn field="lastUpdated" header="Last Updated" sortable></ReactColumn>
          <ReactColumn field="accountId" header="Account" sortable body={accountIdBodyTemplate}></ReactColumn>
          <ReactColumn field="client" header="Client" sortable></ReactColumn>
          <ReactColumn field="instance" header="Instance" sortable></ReactColumn>
          <ReactColumn field="status" header="Status" sortable></ReactColumn>
          <ReactColumn header="Action" body={viewActionTemplate} style={{ width: '4rem', textAlign: 'center' }} />
        </DataTable>
      </div>
    </div>
  );
};
