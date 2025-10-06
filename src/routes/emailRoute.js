import express from "express";
import sgMail from "@sendgrid/mail";
import fetch from "node-fetch"; // npm install node-fetch
import { authenticateToken } from "../middleware/jwtAuth.js";
import { sendResponse } from "../utils/response.js";

const router = express.Router();
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

router.post("/send", authenticateToken, async (req, res) => {
  try {
    const { to, subject, body, attachments } = req.body;

    if (!to || !subject || !body) {
      return sendResponse(res, {
        status: "error",
        message: "Missing required fields: to, subject, body",
      })
    }

    // --- Convert URLs to SendGrid-compatible attachments ---
    let sgAttachments = [];
    if (attachments && attachments.length > 0) {
      for (const url of attachments) {
        const response = await fetch(url);
        if (!response.ok) {
          return sendResponse(res, {
            status: "error",
            message: `Failed to fetch attachment: ${url}`,
          })
        }

        const buffer = await response.arrayBuffer();
        const base64Content = Buffer.from(buffer).toString("base64");

        // Extract filename from URL
        const filename = url.split("/").pop().split("?")[0];

        // Detect MIME type (optional, you can hardcode if needed)
        const type = filename.endsWith(".json")
          ? "application/json"
          : filename.endsWith(".pdf")
          ? "application/pdf"
          : "application/octet-stream";

        sgAttachments.push({
          content: base64Content,
          filename,
          type,
          disposition: "attachment",
        });
      }
    }

    const msg = {
      to,
      from: process.env.SENDGRID_SENDER_EMAIL,
      subject,
      text: body,
      html: `<p>${body}</p>`,
      attachments: sgAttachments,
    };

    await sgMail.send(msg);

    return sendResponse(res, {
      status: "success",
      message: "Email sent successfully",
    })
  } catch (err) {
    console.error("SendGrid Error:", err);
    return sendResponse(res, {
      status: "error",
      message: err.message,
    })
  }
});

export default router;
