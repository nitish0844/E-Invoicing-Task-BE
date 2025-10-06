import { Router } from "express";
import { register, login, logout, refreshToken } from "../controllers/authController.js";
import { validate } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../schema/auth.schema.js";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh-token", refreshToken);

export default router;
