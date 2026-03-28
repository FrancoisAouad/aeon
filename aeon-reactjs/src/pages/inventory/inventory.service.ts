import { axios } from '../../api/axios';
import { InventoryItem } from '../../global/global.interfaces';
import { MOCK_INVENTORY_DATA } from './inventory.config';

export const addInventory = () => {
  // not empty
};

export const getInventoryAPI = async () => {
  try {
    const res = await axios.get('http://192.168.10.40:5021/api/inventories');
    return res.data;
  } catch (err) {
    throw err;
  }
};

export const deleteInventory = async (id: string) => {
  try {
    await axios.delete(`http://localhost:5021/api/articles/${id}`);
  } catch (err) {
    throw err;
  }
};

export const getInventory = (): Promise<InventoryItem[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(MOCK_INVENTORY_DATA);
    }, 500);
  });
};
