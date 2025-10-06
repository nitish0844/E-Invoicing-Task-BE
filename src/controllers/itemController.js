import { paginate } from "../Helper/pagination.js";

export const getItems = (model, select = {}) => {
  return async (req, res) => {
    try {
      const result = await paginate({
        model,
        select,
        req,
      });

      res.json({
        success: true,
        message: "Items fetched successfully",
        ...result,
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };
};
