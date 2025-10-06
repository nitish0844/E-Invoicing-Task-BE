import { Router } from "express";
import { authenticateToken } from "../middleware/jwtAuth.js";
import { getReadinessReport, listReports } from "../controllers/reportsController.js";
import { sendResponse } from "../utils/response.js";

const router = Router();

// Map of available reports
const reports = {
  "readiness": getReadinessReport, // GET /report/readiness?id=<reportId>
  "list": listReports,             // GET /report/list
};

// GET /report/:reportName
router.get("/:reportName", authenticateToken, async (req, res) => {
  const { reportName } = req.params;

  if (!reports[reportName]) {
    return sendResponse(res, {
      status: "error",
      message: "Report not found",
    })
  }

  await reports[reportName](req, res);
});

export default router;
