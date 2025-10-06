import prisma from "../config/db.js";
import { paginate } from "../Helper/pagination.js";
import { sendResponse } from "../utils/response.js";

export const getReadinessReport = async (req, res) => {
  try {
    const { id } = req.query;

    if (!id) {
      return sendResponse(res, {
        status: "error",
        message: "Report id is required",
      });
    }

    const report = await prisma.report.findUnique({
      where: { id },
    });

    if (!report) {
      return sendResponse(res, {
        status: "error",
        message: "Report not found",
      });
    }

    return sendResponse(res, {
      success: true,
      message: "Readiness report fetched successfully",
      data: [report], // keep it as array to be consistent with your frontend
    });
  } catch (err) {
    return sendResponse(res, {
      status: "error",
      message: err.message,
    });
  }
};


// Fetch latest reports (with pagination too)
export const listReports = async (req, res) => {
  try {
    const result = await paginate({
      model: prisma.report,
      req,
      searchableFields: ["format", "fileName", "readinessLabel"],
      orderBy: { createdAt: "desc" },
    });

    return sendResponse(res, {
      success: true,
      message: "Reports fetched successfully",
      ...result,
    })
  } catch (err) {
    return sendResponse(res, {
      status: "error",
      message: err.message,
    })
  }
};
