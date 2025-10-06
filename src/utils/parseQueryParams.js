export const parseQueryParams = (req, defaultSortField = "createdAt") => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.per_page) || 10;
  const search = req.query.search || "";

  let filters = {};
  if (req.query.filters) {
    try {
      filters = JSON.parse(req.query.filters);
    } catch (err) {
      filters = {};
    }
  }

  const sortField = req.query.sort_field || defaultSortField;
  const sortOrder = req.query.sort_order || "asc"; // asc or desc

  return { page, limit, search, filters, sortField, sortOrder };
};
