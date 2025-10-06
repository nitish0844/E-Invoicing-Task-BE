import express from "express";
import fs from "fs";
import { parse } from "csv-parse";
import { PrismaClient } from "@prisma/client";
import { authenticateToken } from "../middleware/jwtAuth.js";
import { sendResponse } from "../utils/response.js";
import { supabase } from "../config/supabaseClient.js";
import streamBuffers from "stream-buffers"; // npm install stream-buffers
import PDFDocument from "pdfkit";

const prisma = new PrismaClient();
const router = express.Router();

// --- Load schema ---
const getsSchemaFile = fs.readFileSync("src/schema/gets_v0_1_schema.json");
const getsSchema = JSON.parse(getsSchemaFile);
const getsSchemaPaths = getsSchema.fields.map((f) => f.path);

// --- Helpers ---
const normalizeKey = (key) =>
  key && typeof key === "string" ? key.toLowerCase().replace(/\s|_/g, "") : "";

const computeScore = (total, passed) =>
  total === 0 ? 100 : Math.round((passed / total) * 100);

const isCloseMatch = (key, schemaKey) =>
  normalizeKey(schemaKey).includes(normalizeKey(key)) ||
  normalizeKey(key).includes(normalizeKey(schemaKey));

// --- Map short field names to schema paths ---
const keyMap = {
  inv_id: "invoice.id",
  date: "invoice.issue_date",
  seller_name: "seller.name",
  buyer_name: "buyer.name",
  total_excl_vat: "invoice.total_excl_vat",
  vat_amount: "invoice.vat_amount",
  total_incl_vat: "invoice.total_incl_vat",
  seller_trn: "seller.trn",
  buyer_trn: "buyer.trn",
  currency: "invoice.currency",
};

// --- CSV Parser ---
const parseCSVString = async (csvString) => {
  return new Promise((resolve, reject) => {
    parse(
      csvString,
      { columns: true, skip_empty_lines: true, trim: true },
      (err, output) => (err ? reject(err) : resolve(output.slice(0, 200)))
    );
  });
};

// --- ✅ Normalization: unify CSV + JSON structure ---
const normalizeData = (arr) =>
  arr.map((d) => ({
    inv_id: d.inv_id || d.inv_no || "",
    date: d.date || d.issued_on || "",
    currency: d.currency || d.curr || "",
    seller_name: d.seller_name || d.sellerName || "",
    seller_trn: d.seller_trn || d.sellerTax || "",
    buyer_name: d.buyer_name || d.buyerName || "",
    buyer_trn: d.buyer_trn || d.buyerTax || "",
    total_excl_vat: Number(d.total_excl_vat) || Number(d.totalNet) || 0,
    vat_amount: Number(d.vat_amount) || Number(d.vat) || 0,
    total_incl_vat: Number(d.total_incl_vat) || Number(d.grandTotal) || 0,
    seller_country: d.seller_country || "",
    buyer_country: d.buyer_country || d.buyerCountry || "",
    seller_city: d.seller_city || "",
    buyer_city: d.buyer_city || "",
    lines: d.lines
      ? d.lines
      : [
          {
            sku: d.lineSku || "",
            description: d.description || "",
            qty: Number(d.lineQty) || 0,
            unit_price: Number(d.linePrice) || 0,
            line_total: Number(d.lineTotal) || 0,
          },
        ],
  }));

// --- POST /analyze ---
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { uploadId, country, erp, technicalReadiness } = req.body;
    if (!uploadId)
      return sendResponse(res, {
        status: "error",
        message: "Missing uploadId",
      });
    if (!country)
      return sendResponse(res, {
        status: "error",
        message: "Country is required",
      });
    if (!erp)
      return sendResponse(res, { status: "error", message: "ERP is required" });

    const uploadRecord = await prisma.upload.findUnique({
      where: { uploadId },
    });
    if (!uploadRecord)
      return sendResponse(res, {
        status: "error",
        message: "Upload not found",
      });

    let data = [];

    if (
      (uploadRecord.format === "csv" || uploadRecord.format === "json") &&
      uploadRecord.filePath
    ) {
      // Download file from Supabase bucket
      const { data: fileBuffer, error } = await supabase.storage
        .from("analysis-uploads")
        .download(uploadRecord.filePath);

      if (error) throw new Error(`Failed to download file: ${error.message}`);

      const fileContent = Buffer.from(await fileBuffer.arrayBuffer()).toString(
        "utf-8"
      );

      if (uploadRecord.format === "csv") {
        data = await parseCSVString(fileContent);
      } else {
        data = JSON.parse(fileContent).slice(0, 200);
      }
    } else if (uploadRecord.content) {
      // Inline JSON content
      try {
        data = JSON.parse(uploadRecord.content).slice(0, 200);
      } catch (err) {
        return sendResponse(res, {
          status: "error",
          message: "Invalid JSON content",
        });
      }
    }

    // --- Check for empty data ---
    if (!data || data.length === 0) {
      return sendResponse(res, {
        status: "error",
        message: "No data available in uploaded JSON or file",
        data: [],
      });
    }
    // --- ✅ Normalize all data before analysis ---
    data = normalizeData(data);

    // --- Schema matching ---
    const uploadedKeys = Object.keys(data[0] || {});
    const schemaMatch = {};
    uploadedKeys.forEach((key) => {
      const mappedKey = keyMap[key] || key; // map short key to schema path
      if (getsSchemaPaths.includes(mappedKey))
        // exact match in schema
        schemaMatch[key] = "Matched";
      else if (getsSchemaPaths.some((sKey) => isCloseMatch(mappedKey, sKey)))
        schemaMatch[key] = "Close"; // similar name
      else schemaMatch[key] = "Missing"; // not found
    });

    // --- Rules Validation ---
    const ruleChecks = {
      TOTALS_BALANCE: data.every(
        (d) =>
          Math.abs(
            (d.total_excl_vat || 0) +
              (d.vat_amount || 0) -
              (d.total_incl_vat || 0)
          ) <= 0.01
      )
        ? "Pass"
        : "Fail",

      LINE_MATH: data.every((d) =>
        d.lines?.every(
          (l) => Math.abs(l.qty * l.unit_price - l.line_total) <= 0.01
        )
      )
        ? "Pass"
        : "Fail",

      DATE_ISO: data.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
        ? "Pass"
        : "Fail",

      CURRENCY_ALLOWED: data.every((d) =>
        ["AED", "SAR", "MYR", "USD", "EURO"].includes(d.currency)
      )
        ? "Pass"
        : "Fail",

      TRN_PRESENT: data.every((d) => d.seller_trn && d.buyer_trn)
        ? "Pass"
        : "Fail",
    };

    // --- Compute scores ---
    const dataPct = computeScore(
      uploadedKeys.length,
      uploadedKeys.filter((k) => schemaMatch[k] === "Matched").length
    );
    const coveragePct = computeScore(
      getsSchemaPaths.length,
      Object.values(schemaMatch).filter((v) => v === "Matched").length
    );
    const rulesPct = computeScore(
      5,
      Object.values(ruleChecks).filter((v) => v === "Pass").length
    );
    const posturePct = 95;
    const overallPct = Math.round(
      dataPct * 0.25 + coveragePct * 0.35 + rulesPct * 0.3 + posturePct * 0.1
    );

    const scores = {
      data: dataPct,
      coverage: coveragePct,
      rules: rulesPct,
      posture: posturePct,
      overall: overallPct,
    };

    // --- Readiness label ---
    let readinessLabel = "Low";
    if (overallPct > 75) readinessLabel = "High";
    else if (overallPct > 50) readinessLabel = "Medium";

    // --- Generate download link ---
    let downloadUrl = null;
    if (uploadRecord.filePath) {
      const { data: signedUrlData, error: signedUrlError } =
        await supabase.storage
          .from("analysis-uploads")
          .createSignedUrl(uploadRecord.filePath, 60 * 60);

      if (signedUrlError)
        console.error("Error generating signed URL:", signedUrlError);
      else downloadUrl = signedUrlData.signedUrl;
    }

    // --- Save report ---
    const report = await prisma.report.create({
      data: {
        uploadId,
        country,
        erp,
        technicalReadiness: technicalReadiness,
        downloadUrl,
        fileName: uploadRecord.fileName,
        format: uploadRecord.format,
        schemaMatch,
        ruleChecks,
        readinessLabel,
        scores,
        dataPreview: data.slice(0, 20),
      },
    });

    return sendResponse(res, {
      status: "success",
      message: "Report created successfully",
      data: { ...report, downloadUrl },
    });
  } catch (err) {
    console.error(err);
    return sendResponse(res, { status: "error", message: err.message });
  }
});


router.get("/download/:reportId", authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;

    if (!reportId) {
      return sendResponse(res, { status: "error", message: "Report ID is required" });
    }

    const report = await prisma.report.findUnique({
      where: { id: reportId }, // Convert if Prisma uses Int
    });

    if (!report) {
      return sendResponse(res, { status: "error", message: "Report not found" });
    }

    // --- Generate PDF in memory ---
    const doc = new PDFDocument({ margin: 30, size: "A4" });
    const writableStream = new streamBuffers.WritableStreamBuffer({
      initialSize: 1024 * 1024, // 1MB
      incrementAmount: 1024 * 1024, // grow by 1MB chunks
    });
    doc.pipe(writableStream);

    // PDF Content
    doc.fontSize(18).text(`Analysis Report - ${report.fileName}`, { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Readiness Label: ${report.readinessLabel}`);
    doc.text(`Overall Score: ${report.scores.overall}`);
    doc.text(`Data Coverage: ${report.scores.data}`);
    doc.text(`Schema Coverage: ${report.scores.coverage}`);
    doc.text(`Rules Passed: ${report.scores.rules}`);
    doc.moveDown();

    const tableData = report.dataPreview || [];
    if (tableData.length > 0) {
      const headers = Object.keys(tableData[0]);
      doc.font("Helvetica-Bold");
      headers.forEach((h, i) => doc.text(h.toUpperCase(), { continued: i !== headers.length - 1, width: 80 }));
      doc.moveDown();
      doc.font("Helvetica");
      tableData.forEach((row) => {
        headers.forEach((h, i) => {
          let cell = row[h];
          if (typeof cell === "object") cell = JSON.stringify(cell);
          doc.text(cell ?? "", { continued: i !== headers.length - 1, width: 80 });
        });
        doc.moveDown();
      });
    } else {
      doc.text("No data available", { align: "center" });
    }

    doc.end();

    // Wait until PDF is fully generated
    const pdfBuffer = await new Promise((resolve, reject) => {
      writableStream.on("finish", () => resolve(writableStream.getContents()));
      writableStream.on("error", reject);
    });

    // --- Upload PDF to Supabase ---
    const bucketName = "analysis-reports"; // create this bucket in Supabase
    const filePath = `report_${report.id}.pdf`;

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, pdfBuffer, { contentType: "application/pdf", upsert: true });

    if (uploadError) throw uploadError;

    // --- Generate signed URL ---
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 60 * 60); // valid for 1 hour

    if (signedUrlError) throw signedUrlError;

    return sendResponse(res, {
      status: "success",
      message: "Report generated successfully",
      data: { downloadUrl: signedUrlData.signedUrl },
    });
  } catch (err) {
    console.error(err);
    return sendResponse(res, { status: "error", message: err.message });
  }
});

export default router;
