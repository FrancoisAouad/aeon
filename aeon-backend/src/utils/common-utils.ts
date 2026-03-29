import { Filter, Query } from '../global/global.interfaces';
import values from '../config/default-values';
import { PrismaSorting } from '../config/enums';

/**
 * @interface AggregationConfig - Configuration to make the utility model-agnostic
 */
interface AggregationConfig {
  defaultSortKey: string;
  searchFields: string[];
}

/**
 * @function handleAggregationOptions - Orchestrates pagination, filtering, and sorting logic
 * @description Maps frontend Query parameters to Prisma-compatible database options
 */
export const handleAggregationOptions = (options: Query, config: AggregationConfig = { defaultSortKey: 'createdAt', searchFields: [] }): any => {
  const { search, sortBy, sort, limit, filter } = options;

  // 1. Pagination Calculation
  // We handle both 'page' and 'skip' to support different frontend implementations
  const page = options.page ? Math.max(1, Number(options.page)) : 1;
  const take = limit ? Math.max(1, Number(limit)) : 10;
  const skip = (page - 1) * take;

  // 2. Dynamic Filtering Logic
  let where = {};
  if (filter) {
    try {
      const filterObj = JSON.parse(filter);
      where = createFilteringWhereClauseObject(filterObj);
    } catch (e) {
      where = {}; // Fallback for malformed JSON
    }
  }

  // 3. Global Search Implementation (Case-Insensitive)
  if (search && config.searchFields.length > 0) {
    where['OR'] = config.searchFields.map((field) => ({
      [field]: { contains: search, mode: 'insensitive' },
    }));
  }

  // 4. Dynamic Sorting Logic
  const finalSortBy = sortBy && values().allowedSortingFields.includes(sortBy) ? sortBy : config.defaultSortKey;

  const sortValue = sort && sort.toLowerCase() === 'asc' ? PrismaSorting.ASC : PrismaSorting.DESC;

  const orderBy = { [finalSortBy]: sortValue };

  return { where, orderBy, skip, take, page };
};

/**
 * @function createFilteringWhereClauseObject - Recursively builds Prisma where clauses
 * @description Automatically detects strings for partial matches and objects for ranges
 */
const createFilteringWhereClauseObject = (filter: Filter) => {
  const whereClause = {};

  Object.keys(filter).forEach((key) => {
    const value = filter[key];

    // Handle Range/Numeric Filters (gt, lt, btw)
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const operation = Object.keys(value)[0].toLowerCase();
      if (values().allowedOperations.includes(operation)) {
        whereClause[key] = generateNumericValueFilter(value, operation);
        return;
      }
    }

    // Handle String Filters (Case Insensitive Partial Match)
    if (typeof value === 'string') {
      whereClause[key] = { contains: value, mode: 'insensitive' };
      return;
    }

    // Default: Direct Match
    whereClause[key] = value;
  });

  return whereClause;
};

/**
 * @function generateNumericValueFilter - Handles range and comparison operations for database queries
 */
const generateNumericValueFilter = (operationObj: any, operation: string) => {
  switch (operation) {
    case 'gt':
      return { gte: operationObj[operation] };
    case 'lt':
      return { lte: operationObj[operation] };
    case 'btw':
      const [min, max] = operationObj[operation];
      return { AND: [{ gte: min }, { lte: max }] };
    default:
      return operationObj[operation];
  }
};
