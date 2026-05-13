import { Router } from "express";
import * as favorite from "../controllers/favoriteController.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

router.use(authenticate(true));

router.get("/", favorite.listFavorites);
router.post("/", favorite.addFavorite);
router.delete("/:listingId", favorite.removeFavorite);

export default router;
