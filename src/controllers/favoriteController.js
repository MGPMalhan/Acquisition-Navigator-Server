import { Favorite } from "../models/Favorite.js";
import { Listing } from "../models/Listing.js";
import { ApiError } from "../utils/ApiError.js";

export async function listFavorites(req, res, next) {
  try {
    const favorites = await Favorite.find({ user: req.user._id })
      .populate("listing")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: favorites });
  } catch (e) {
    next(e);
  }
}

export async function addFavorite(req, res, next) {
  try {
    const { listingId } = req.body;
    const listing = await Listing.findById(listingId);
    if (!listing) throw new ApiError(404, "Listing not found");

    try {
      await Favorite.create({ user: req.user._id, listing: listingId });
    } catch (e) {
      if (e.code === 11000) {
        return res.json({ success: true, message: "Already favorited" });
      }
      throw e;
    }

    await Listing.findByIdAndUpdate(listingId, { $inc: { shortlistCount: 1 } });
    res.status(201).json({ success: true, message: "Added" });
  } catch (e) {
    next(e);
  }
}

export async function removeFavorite(req, res, next) {
  try {
    const listingId = req.params.listingId;
    const removed = await Favorite.findOneAndDelete({
      user: req.user._id,
      listing: listingId,
    });
    if (removed) {
      await Listing.findOneAndUpdate(
        { _id: listingId, shortlistCount: { $gt: 0 } },
        { $inc: { shortlistCount: -1 } }
      );
    }
    res.json({ success: true, message: removed ? "Removed" : "Not found" });
  } catch (e) {
    next(e);
  }
}
