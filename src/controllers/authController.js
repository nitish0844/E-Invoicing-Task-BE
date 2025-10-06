import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../config/db.js";
import { JWT_SECRET, AES_SECRET } from "../config/jwt.js";
import { sendResponse } from "../utils/response.js";
import CryptoJS from "crypto-js";

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Name, email, and password are required" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    res.json({ message: "User registered successfully", userId: user.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const login = async (req, res) => {
  try {
    // Frontend sends { encrypted_payload: "...." }
    const { encrypted_payload } = req.body;

    if (!encrypted_payload) {
      return sendResponse(res, {
        status: "error",
        message: "Missing encrypted payload",
      });
    }

    // 🔑 Decrypt
    const bytes = CryptoJS.AES.decrypt(
      encrypted_payload,
      CryptoJS.enc.Utf8.parse(AES_SECRET), // must match frontend URL.secretKey
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
    );

    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);

    if (!decryptedString) {
      return sendResponse(res, {
        status: "error",
        message: "Failed to decrypt payload",
      });
    }

    const decryptedData = JSON.parse(decryptedString);

    const { emp_code, password } = decryptedData;

    // 2. Fetch user
    const user = await prisma.user.findUnique({ where: { email: emp_code } }); // assuming emp_code maps to email

    if (!user) {
      return sendResponse(res, {
        status: "error",
        message: `User with AD Code : ${emp_code} does not exist`,
      });
    }

    // 3. Compare password
    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return sendResponse(res, {
        status: "error",
        message: "Incorrect password",
      });
    }

    // 4. Generate JWT tokens
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    // 5. Save refresh token in DB
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return sendResponse(res, {
      data: { access_token: accessToken, refresh_token: refreshToken },
      metadata: { userId: user.id, name: user.name },
      status: "success",
      message: `Welcome back, ${user.name}!`,
    });
  } catch (err) {
    return sendResponse(
      res,
      {
        status: "error",
        message: "Internal server error",
      },
      500
    );
  }
};

export const refreshToken = async (req, res) => {
  const { token } = req.body;

  if (!token) return res.status(401).json({ error: "Refresh token required" });

  try {
    const user = await prisma.user.findFirst({
      where: { refreshToken: token },
    });
    if (!user) return res.status(403).json({ error: "Invalid refresh token" });

    jwt.verify(token, process.env.JWT_REFRESH_SECRET, async (err, decoded) => {
      if (err)
        return res
          .status(403)
          .json({ error: "Invalid or expired refresh token" });

      // Generate new access token
      const accessToken = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: "15m" }
      );

      // (optional but better) rotate refresh token
      const newRefreshToken = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
      );

      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: newRefreshToken },
      });

      res.json({ accessToken, refreshToken: newRefreshToken });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const logout = async (req, res) => {
  const { userId } = req.body;

  await prisma.user.update({
    where: { id: userId },
    data: { refreshToken: null },
  });

  res.json({ message: "Logged out successfully" });
};
