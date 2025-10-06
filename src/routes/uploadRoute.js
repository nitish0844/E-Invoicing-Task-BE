import express from "express";
import multer from "multer";
import { PrismaClient } from "@prisma/client";
import { authenticateToken } from "../middleware/jwtAuth.js";
import { sendResponse } from "../utils/response.js";
import { supabase } from "../config/supabaseClient.js";

const prisma = new PrismaClient();
const router = express.Router();
const upload = multer(); // memory storage

router.post("/", authenticateToken, upload.single("file"), async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId)
      return sendResponse(res, {
        status: "error",
        message: "User not authenticated",
      });

    const uploadId = `u_${Date.now()}`;
    let recordData;

    if (req.file) {
      const bucketName = "analysis-uploads";
      const filePath = `${uploadId}_${req.file.originalname}`;

      // Upload to Supabase bucket
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, req.file.buffer, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError)
        throw new Error(`Supabase upload failed: ${uploadError.message}`);

      // Optional: signed URL for frontend download
      const { data: signedUrlData, error: signedUrlError } =
        await supabase.storage
          .from(bucketName)
          .createSignedUrl(filePath, 60 * 60);
      if (signedUrlError)
        throw new Error(
          `Failed to generate signed URL: ${signedUrlError.message}`
        );

      recordData = {
        uploadId,
        fileName: req.file.originalname,
        filePath, // store **bucket path**, NOT signed URL
        signedUrl: signedUrlData.signedUrl, // optional
        format: req.file.mimetype.includes("csv") ? "csv" : "json",
        userId,
      };
    } else if (req.body.text) {
      const { text, country, erp } = req.body;
      recordData = {
        uploadId,
        fileName: `inline_${uploadId}.txt`,
        format: "json",
        country,
        erp,
        content: text,
        userId,
      };
    } else {
      return sendResponse(res, {
        status: "error",
        message: "No file or text provided",
      });
    }

    const record = await prisma.upload.create({ data: recordData });

    return sendResponse(res, {
      status: "success",
      message: "Upload successful",
      data: { uploadId: record.uploadId, fileUrl: record.signedUrl || null },
    });
  } catch (err) {
    console.error(err);
    return sendResponse(res, { status: "error", message: err.message });
  }
});

export default router;
