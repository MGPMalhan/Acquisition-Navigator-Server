import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { requireRoles } from "../middleware/auth.js";
import * as rec from "../controllers/recommendationController.js";

const router = Router();

router.get(
  "/",
  authenticate(true),
  requireRoles("buyer", "admin"),
  rec.getRecommendations
);

export default router;
