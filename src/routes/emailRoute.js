import express from "express";
import sgMail from "@sendgrid/mail";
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
      });
    }

    let fullBody = body;
    if (attachments && attachments.length > 0) {
      fullBody += "\n\nAttachments:\n" + attachments.join("\n");
    }

    const msg = {
      to,
      from: process.env.SENDGRID_SENDER_EMAIL,
      subject,
      text: fullBody,
      html: `<p>${fullBody.replace(/\n/g, "<br>")}</p>`,
    };

    await sgMail.send(msg);

    return sendResponse(res, {
      status: "success",
      message: "Email sent successfully",
    });
  } catch (err) {
    console.error("SendGrid Error:", err);
    return sendResponse(res, {
      status: "error",
      message: err.message,
    });
  }
});

export default router;
