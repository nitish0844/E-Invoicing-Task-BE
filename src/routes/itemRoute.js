import { Router } from "express";
import prisma from "../config/db.js";
import { getItems } from "../controllers/itemController.js";
import { authenticateToken } from "../middleware/jwtAuth.js";

const router = Router();

router.get("/:table", authenticateToken, async (req, res) => {
  const { table } = req.params;

  const tables = {
    user: { model: prisma.user, select: { id: true, name: true, email: true, createdAt: true } },
    product: { model: prisma.product, select: { id: true, name: true, price: true, createdAt: true } },
    order: { model: prisma.order, select: { id: true, orderNumber: true, status: true, createdAt: true } },
  };

  if (!tables[table]) {
    return res.status(400).json({ success: false, message: "Invalid table" });
  }

  const controller = getItems(tables[table].model, tables[table].select);
  await controller(req, res);
});

export default router;
