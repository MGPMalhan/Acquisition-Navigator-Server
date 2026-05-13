import { Router } from "express";
import { body } from "express-validator";
import * as auth from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

router.post(
  "/register",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 }),
    body("role").isIn(["buyer", "seller"]),
    body("fullName").optional().trim(),
    body("phone").optional().trim(),
    body("nicOrPassport").optional().trim(),
  ],
  auth.register
);

router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").notEmpty(),
  ],
  auth.login
);

router.get("/me", authenticate(true), auth.me);

export default router;
