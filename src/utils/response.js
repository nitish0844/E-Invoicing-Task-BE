export const sendResponse = (
  res,
  { data = [], metadata = [], status = "success", message = "" },
  code = 200
) => {
  return res.status(code).json({
    data,
    metadata,
    status,
    message,
  });
};
