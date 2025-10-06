import { parseQueryParams } from "../utils/parseQueryParams.js";

export const paginate = async ({ model, select, include, req, searchableFields=[] }) => {
  const { page = 1, limit = 10, search, filters, sortField, sortOrder } =
    parseQueryParams(req);

  const where = {};

  // Apply individual filters (_eq, _like)
  for (const key in filters) {
    const [field, operator] = key.split("_");
    const value = filters[key];
    if (!field || !operator) continue;

    if (operator === "eq") {
      where[field] = value;
    } else if (operator === "like") {
      where[field] = { contains: value, mode: "insensitive" };
    }
  }

  // Global search
  if (search && Array.isArray(searchableFields) && searchableFields.length) {
    where.OR = searchableFields.map((field) => ({
      [field]: { contains: search, mode: "insensitive" },
    }));
  }


  // Sorting
  const orderBy = sortField
    ? { [sortField]: sortOrder }
    : { createdAt: "desc" };

  // Return all data if page = -1
  if (page === -1) {
    const allData = await model.findMany({ where, orderBy, select, include });
    const total = allData.length;

    return {
      data: allData,
      metadata: {
        page,
        per_page: total,
        total_number_of_page: 1,
        records: total,
        summary: {},
      },
    };
  }

  // Normal pagination
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    model.findMany({ skip, take: limit, where, orderBy, select, include }),
    model.count({ where }),
  ]);

  return {
    data,
    metadata: {
      page,
      per_page: limit,
      total_number_of_page: Math.ceil(total / limit),
      records: total,
      summary: {},
    },
  };
};
