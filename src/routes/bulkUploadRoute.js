import { Router } from "express";
import multer from "multer";
import XLSX from "xlsx";
import prisma from "../config/db.js";
import { authenticateToken } from "../middleware/jwtAuth.js";

const router = Router();
const upload = multer({ dest: "uploads/" });

router.post(
  "/product",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Read Excel file
      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

      const rows = data.map((row) => ({
        name: row.Name, // Excel column "Name"
        price: parseFloat(row.Price), // Excel column "Price"
      }));

      await prisma.product.createMany({
        data: rows,
        skipDuplicates: true,
      });

      res.json({
        message: "✅ Excel data uploaded successfully",
        rows: data.length,
      });
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "❌ Error uploading Excel", error: error.message });
    }
  }
);

export default router;
