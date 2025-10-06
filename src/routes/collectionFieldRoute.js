import { Router } from "express";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/jwtAuth.js";
import { sendResponse } from "../utils/response.js";

const router = Router();

router.get("/:name", authenticateToken, async (req, res) => {
  try {
    const { name } = req.params;
    const fields = await prisma.collectionsField.findMany({
      where: { collection: name },
      orderBy: { sort: "asc" },
    });

    if (!fields || fields.length === 0) {
      return sendResponse(res, {
        status: "error",
        message: "Fields not found",
      })
    }
    return sendResponse(res, {
      success: true,
      message: "Fields fetched successfully",
      data: fields,
    })
  } catch (err) {
    return sendResponse(res, {
      status: "error",
      message: err.message,
    })
  }
});

export default router;