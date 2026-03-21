import { useState, useEffect, useRef } from 'react';

import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { getInventory } from './inventory.service';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Toast } from 'primereact/toast';
import { InputNumber } from 'primereact/inputnumber';

import { EToastType } from '../../global/global.enums';
import { InventoryItem } from '../../global/global.interfaces';
import { InventoryGridHeader } from './inventory.component';

import 'primereact/resources/themes/lara-light-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

export const InventoryPage = () => {
  const [data, setData] = useState<InventoryItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<InventoryItem[]>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [statuses] = useState(['In Stock', 'Low Stock', 'Out of Stock']);

  const dt = useRef<DataTable<InventoryItem[]>>(null);
  const toast = useRef<Toast>(null);

  const showToast = (severity: EToastType, summary: string, detail?: string) => {
    toast.current?.show({ severity, summary, detail, life: 3000 });
  };

  const exportCSV = () => {
    dt.current?.exportCSV();
  };

  const getInventoryStatus = (item: InventoryItem) => {
    switch (item.inventoryStatus) {
      case 'In Stock':
        return 'success';
      case 'Low Stock':
        return 'warning';
      case 'Out of Stock':
        return 'danger';
      default:
        return null;
    }
  };

  const statusEditor = (options: any) => {
    return (
      <Dropdown
        value={options.value}
        options={statuses}
        onChange={(e) => options.editorCallback(e.value)}
        placeholder="Select Status"
        itemTemplate={(option: string) => <Tag value={option} severity={getInventoryStatus({ ...options.rowData, inventoryStatus: option })} />}
        className="w-full"
      />
    );
  };

  const textEditor = (options: any) => {
    return <InputText type="text" value={options.value} onChange={(e) => options.editorCallback(e.target.value)} className="w-full" />;
  };

  const priceEditor = (options: any) => {
    return (
      <InputNumber
        value={options.value}
        onValueChange={(e) => options.editorCallback(e.value)}
        mode="decimal"
        minFractionDigits={2}
        className="w-full"
      />
    );
  };

  const statusBodyTemplate = (rowData: InventoryItem) => {
    return <Tag value={rowData.inventoryStatus} severity={getInventoryStatus(rowData)} />;
  };

  const priceBodyTemplate = (rowData: InventoryItem) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(rowData.unitPrice);
  };

  const onRowEditComplete = (e: any) => {
    const _data = [...data];
    const { newData, index } = e;
    _data[index] = newData;
    setData(_data);
    showToast(EToastType.SUCCESS, 'Row Edited', `SKU: ${newData.sku} updated.`);
  };

  useEffect(() => {
    getInventory().then((data) => setData(data));
  }, []);

  return (
    <div className="card p-fluid" style={{ padding: '2rem' }}>
      <Toast ref={toast} />

      <div className="surface-card p-4 shadow-2 border-round" style={{ background: '#fff', borderRadius: '8px', padding: '1.5rem' }}>
        <InventoryGridHeader
          globalFilter={globalFilter}
          setGlobalFilter={setGlobalFilter}
          selectedItems={selectedItems}
          onExport={exportCSV}
          addActions={{ onClick: () => showToast(EToastType.SUCCESS, 'Click', 'Add Clicked') }}
          deleteAction={{ onClick: () => showToast(EToastType.WARN, 'Click', 'Delete Clicked') }}
        />

        <DataTable
          ref={dt}
          value={data}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 20]}
          editMode="row"
          onRowEditComplete={onRowEditComplete}
          dataKey="_id"
          selection={selectedItems}
          onSelectionChange={(e) => setSelectedItems(e.value)}
          selectionMode="checkbox"
          globalFilter={globalFilter}
          emptyMessage="No inventory items found."
          showGridlines={false}
          rowHover
        >
          <Column selectionMode="multiple" headerStyle={{ width: '3rem' }}></Column>
          <Column field="sku" header="SKU" editor={textEditor} sortable style={{ width: '10%' }}></Column>
          <Column field="name" header="Product Name" editor={textEditor} sortable style={{ width: '25%' }}></Column>
          <Column field="category" header="Category" editor={textEditor} sortable style={{ width: '15%' }}></Column>
          <Column field="quantity" header="Quantity" editor={textEditor} sortable style={{ width: '10%' }}></Column>
          <Column field="unitPrice" header="Unit Price" body={priceBodyTemplate} editor={priceEditor} sortable style={{ width: '10%' }}></Column>
          <Column field="inventoryStatus" header="Status" body={statusBodyTemplate} editor={statusEditor} sortable style={{ width: '15%' }}></Column>
          <Column rowEditor headerStyle={{ width: '10%', minWidth: '8rem' }} bodyStyle={{ textAlign: 'center' }}></Column>
        </DataTable>
      </div>
    </div>
  );
};
