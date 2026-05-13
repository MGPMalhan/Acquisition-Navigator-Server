import { Listing } from "../models/Listing.js";
import { ApiError } from "../utils/ApiError.js";

export async function uploadListingDocument(req, res, next) {
  try {
    if (!req.file) throw new ApiError(400, "File required");

    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      throw new ApiError(403, "Not allowed");
    }

    const storagePath = `uploads/listings/${req.file.filename}`;
    listing.documents.push({
      fileName: req.file.originalname,
      storagePath,
      mimeType: req.file.mimetype,
    });
    await listing.save();

    res.status(201).json({ success: true, listing });
  } catch (e) {
    next(e);
  }
}

export async function uploadListingCover(req, res, next) {
  try {
    if (!req.file) throw new ApiError(400, "File required");
    if (!req.file.mimetype?.startsWith("image/")) {
      throw new ApiError(400, "Image file required");
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      throw new ApiError(403, "Not allowed");
    }

    listing.coverImagePath = `uploads/listings/${req.file.filename}`;
    await listing.save();

    res.json({ success: true, listing });
  } catch (e) {
    next(e);
  }
}
