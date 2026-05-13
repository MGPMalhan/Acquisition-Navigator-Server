import { Router } from "express";
import { body } from "express-validator";
import * as deal from "../controllers/dealController.js";
import { authenticate, requireRoles } from "../middleware/auth.js";

const router = Router();

router.use(authenticate(true));

router.post(
  "/",
  requireRoles("buyer", "admin"),
  [body("listingId").notEmpty().isMongoId()],
  deal.createDeal
);
router.get("/", deal.listDeals);
router.get("/:id", deal.getDeal);
router.patch("/:id", deal.patchDeal);
router.post("/:id/tasks", deal.addTask);
router.patch("/:id/tasks/:taskId", deal.patchTask);
router.post("/:id/notes", deal.addNote);

export default router;
