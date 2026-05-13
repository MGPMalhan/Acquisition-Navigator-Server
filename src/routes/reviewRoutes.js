import { Router } from "express";
import { body } from "express-validator";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { 
  getApprovedReviews, 
  createReview,
  getAllReviews,
  updateReviewStatus
} from "../controllers/reviewController.js";

const router = Router();

// GET /api/reviews - public, fetch approved reviews
router.get("/", getApprovedReviews);

// POST /api/reviews - protected, submit a new review
router.post(
  "/",
  authenticate(),

  [
    body("quote").isString().trim().notEmpty().withMessage("Quote is required"),
    body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  ],
  createReview
);

// GET /api/reviews/all - admin only
router.get("/all", authenticate(), requireRoles("admin"), getAllReviews);

// PATCH /api/reviews/:id/status - admin only
router.patch(
  "/:id/status",
  authenticate(),
  requireRoles("admin"),
  [
    body("status").isIn(["pending", "approved", "rejected"]).withMessage("Invalid status"),
  ],
  updateReviewStatus
);

export default router;
