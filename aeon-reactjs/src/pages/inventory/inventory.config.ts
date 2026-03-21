import { InventoryItem } from '../../global/global.interfaces';

export const MOCK_INVENTORY_DATA: InventoryItem[] = [
  { _id: '1', sku: 'SR001', name: 'Server Rack 42U', quantity: 50, category: 'Hardware', unitPrice: 1200.0, inventoryStatus: 'In Stock' },
  { _id: '2', sku: 'BD005', name: 'Backup Drive SSD 2TB', quantity: 8, category: 'Storage', unitPrice: 350.5, inventoryStatus: 'Low Stock' },
  { _id: '3', sku: 'NC100', name: 'Network Cable CAT6', quantity: 0, category: 'Networking', unitPrice: 5.99, inventoryStatus: 'Out of Stock' },
  { _id: '4', sku: 'SL999', name: 'Software License Annual', quantity: 15, category: 'Software', unitPrice: 99.0, inventoryStatus: 'In Stock' },
  { _id: '5', sku: 'AP012', name: 'Access Point Wireless', quantity: 3, category: 'Networking', unitPrice: 150.0, inventoryStatus: 'Low Stock' },
];
