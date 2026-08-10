export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  category: string;
  unitPrice: number;
  inventoryStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface Release {
  id: string;
  version: string;
  type: 'Major' | 'Minor' | 'Patch';
  date: string;
  status: 'Released' | 'In Development' | 'Code Freeze' | 'DEV';
}

export interface Product {
  id: string;
  name: string;
  version: string;
  status: 'Released' | 'In Development' | 'Code Freeze' | 'DEV';
  releases: Release[];
}
