import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/jwt.js";
import { sendResponse } from "../utils/response.js";

export function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    return sendResponse(res, {
      status: "error",
      message: "No token provided",
    })
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return sendResponse(res, {
        status: "error",
        message: "Invalid token",
      }, 401)
    }
    req.user = user;
    next();
  });
}
