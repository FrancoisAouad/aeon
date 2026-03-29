import { axios } from '../../api/axios';

const API_BASE_URL = 'http://localhost:5021/api/v2/inventories';

export const InventoryService = {
  /**
   * @function getAll - Fetches paginated inventory items
   * @param params - Contains page, limit, search, sortBy, sort, and filter
   */
  getAll: async (params: any) => {
    const response = await axios.get(API_BASE_URL, { params });
    return response.data.result; // Expected to return { data, meta }
  },

  /**
   * @function getOne - Fetches a single inventory item by ID
   */
  getOne: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/${id}`);
    return response.data.result;
  },

  /**
   * @function create - Adds a new item to the inventory
   */
  create: async (data: any) => {
    const response = await axios.post(API_BASE_URL, data);
    return response.data;
  },

  /**
   * @function update - Partially updates an existing inventory item (used for inline edits)
   */
  update: async (id: string, data: any) => {
    const response = await axios.patch(`${API_BASE_URL}/${id}`, data);
    return response.data;
  },

  /**
   * @function delete - Removes a single inventory item
   */
  delete: async (id: string) => {
    const response = await axios.delete(`${API_BASE_URL}/${id}`);
    return response.data;
  },

  /**
   * @function deleteBatch - Removes multiple inventory items at once
   * Uses DELETE /inventory with { ids: [...] } in the request body.
   */
  deleteBatch: async (ids: string[]) => {
    const response = await axios.delete(API_BASE_URL, {
      data: { ids }, // Axios requires the body of a DELETE request to be inside the 'data' config property
    });
    return response.data;
  },
};
