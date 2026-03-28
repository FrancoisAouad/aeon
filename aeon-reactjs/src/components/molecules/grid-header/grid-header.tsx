import React from 'react';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { GridHeaderProps } from '../../../global/global.types';
import './grid-header.css';

export const GridHeader: React.FC<GridHeaderProps> = ({ globalFilter, selectedItems, addActions, deleteAction }) => {
  return (
    <div className="table-header">
      <div className="search-input-container">
        <span className="p-input-icon-left">
          <i className="pi pi-search" />
          <InputText
            type="search"
            value={globalFilter as any}
            onChange={() => {
              console.log('hitting search');
            }}
            placeholder="Search..."
            className="grid-search-input"
          />
        </span>
      </div>

      <div className="action-buttons-container">
        <Button
          label="Add"
          icon="pi pi-plus"
          className="p-button-primary grid-header-button"
          onClick={addActions?.onClick}
        />
        <Button
          label="Delete"
          icon="pi pi-times"
          className="p-button-danger grid-header-button"
          disabled={!selectedItems.length}
          onClick={deleteAction?.onClick}
        />
      </div>
    </div>
  );
};
