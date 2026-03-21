/* eslint-disable prettier/prettier */
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { InventoryGridHeaderProps } from "../../global/global.interfaces";

export const InventoryGridHeader: React.FC<InventoryGridHeaderProps> = ({ globalFilter, setGlobalFilter, selectedItems, addActions, deleteAction, onExport }) => {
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
                <Button icon="pi pi-plus" severity="success" onClick={addActions.onClick} />
                <Button
                    icon="pi pi-trash"
                    severity="danger"
                    onClick={deleteAction.onClick}
                    disabled={!selectedItems || selectedItems.length === 0}
                />
                <Button icon="pi pi-upload" className="p-button-help" onClick={onExport} />
            </div>

            <span className="p-input-icon-left" style={{ marginLeft: 'auto', width: '450px' }}>
                <InputText
                    type="search"
                    onInput={(e) => setGlobalFilter((e.target as HTMLInputElement).value)}
                    placeholder="Search..."
                    value={globalFilter}
                />
            </span>
        </div>
    );
};