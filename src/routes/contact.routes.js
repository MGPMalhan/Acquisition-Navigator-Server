import { Router } from "express";
import { body } from "express-validator";
import * as contact from "../controllers/contactController.js";

const router = Router();

router.post(
  "/",
  [
    body("name").trim().notEmpty(),
    body("email").isEmail().normalizeEmail(),
    body("message").trim().notEmpty(),
  ],
  contact.submitContact
);

export default router;
