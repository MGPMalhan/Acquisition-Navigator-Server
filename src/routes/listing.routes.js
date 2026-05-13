import { Router } from "express";
import { body } from "express-validator";
import * as listing from "../controllers/listingController.js";
import * as listingUpload from "../controllers/listingUploadController.js";
import { authenticate } from "../middleware/auth.js";
import { requireRoles } from "../middleware/auth.js";
import { createUploadMiddleware } from "../middleware/upload.js";

const router = Router();
const upload = createUploadMiddleware("listings");

router.get("/", authenticate(false), listing.listListings);
router.get("/:id", authenticate(false), listing.getListing);
router.post(
  "/:id/view",
  authenticate(false),
  listing.trackView
);

router.post(
  "/:id/inquiry",
  authenticate(false),
  [
    body("firstName").trim().notEmpty(),
    body("lastName").trim().notEmpty(),
    body("email").isEmail().normalizeEmail(),
    body("phone").optional({ checkFalsy: true }).trim(),
    body("subject").optional().trim(),
    body("message").trim().notEmpty(),
  ],
  listing.submitListingInquiry
);

router.use(authenticate(true));

router.post(
  "/",
  requireRoles("seller", "admin"),
  [
    body("title").trim().notEmpty(),
    body("industry").trim().notEmpty(),
    body("listingType").isIn(["full", "share"]),
    body("status").optional().isIn(["draft", "published", "archived", "closed"]),
    body("description").optional(),
    body("detailedInformation").optional(),
  ],
  listing.createListing
);

router.patch("/:id", requireRoles("seller", "admin"), listing.patchListing);
router.delete("/:id", requireRoles("seller", "admin"), listing.deleteListing);

router.post(
  "/:id/valuation/recalculate",
  requireRoles("seller", "admin"),
  listing.recalculateValuation
);

router.post(
  "/:id/documents",
  requireRoles("seller", "admin"),
  upload.single("file"),
  listingUpload.uploadListingDocument
);

router.post(
  "/:id/cover",
  requireRoles("seller", "admin"),
  upload.single("file"),
  listingUpload.uploadListingCover
);

export default router;
