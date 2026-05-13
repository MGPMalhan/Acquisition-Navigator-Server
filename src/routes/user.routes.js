import { Router } from "express";
import { body } from "express-validator";
import * as user from "../controllers/userController.js";
import { authenticate } from "../middleware/auth.js";
import { createUploadMiddleware } from "../middleware/upload.js";

const router = Router();
const avatarUpload = createUploadMiddleware("avatars");

router.use(authenticate(true));

router.post("/me/avatar", avatarUpload.single("avatar"), user.uploadMyAvatar);

router.patch(
  "/me",
  [
    body("fullName").optional().trim(),
    body("phone").optional().trim(),
    body("nicOrPassport").optional().trim(),
    body("address").optional().trim(),
    body("aboutMe").optional().trim(),
    body("acquisitionTarget").optional().trim(),
    body("skillset").optional().trim(),
    body("socialLinks").optional().isObject(),
    body("socialLinks.linkedin").optional().trim(),
    body("socialLinks.facebook").optional().trim(),
    body("socialLinks.instagram").optional().trim(),
    body("socialLinks.twitter").optional().trim(),
    body("linkedin").optional().trim(),
    body("facebook").optional().trim(),
    body("instagram").optional().trim(),
    body("twitter").optional().trim(),
  ],
  user.updateMe
);

router.patch("/me/search-preferences", user.updateSearchPreferences);

export default router;
