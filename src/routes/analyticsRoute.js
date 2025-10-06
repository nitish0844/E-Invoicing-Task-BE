import express from "express";
import { authenticateToken } from "../middleware/jwtAuth.js";
import { sendResponse } from "../utils/response.js";
import prisma from "../config/db.js";

const router = express.Router();

/**
 * GET /analytics/charts
 * Returns data for dashboard charts
 */
router.get("/charts", authenticateToken, async (req, res) => {
  try {
    // --- Pie Chart: Country Counts ---
    const countryCountsRaw = await prisma.report.groupBy({
      by: ["country"],
      _count: { country: true },
    });

    const countryCounts = countryCountsRaw.map(c => ({
      country: c.country,
      count: c._count.country,
    }));

    // --- Bar Chart: Readiness Levels ---
    const readinessCountsRaw = await prisma.report.groupBy({
      by: ["readinessLabel"],
      _count: { readinessLabel: true },
    });

    const readinessCounts = readinessCountsRaw.map(r => ({
      readinessLabel: r.readinessLabel,
      count: r._count.readinessLabel,
    }));

    return sendResponse(res, {
      success: true,
      message: "Chart data fetched successfully",
      data: {
        countryCounts,
        readinessCounts,
      },
    })
  } catch (err) {
    console.error(err);
    return sendResponse(res, { status: "error", message: err.message });
  }
});

export default router;
