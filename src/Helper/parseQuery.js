export const parseQueryParams = (req, defaultSortField = "createdAt") => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const search = req.query.search || "";

  let filter = {};
  if (req.query.filter) {
    try {
      filter = JSON.parse(req.query.filter);
    } catch (err) {
      filter = {};
    }
  }

  const sortField = req.query.sortField || defaultSortField;
  const sortOrder = req.query.sortOrder || "asc"; // asc or desc

  return { page, limit, search, filter, sortField, sortOrder };
};