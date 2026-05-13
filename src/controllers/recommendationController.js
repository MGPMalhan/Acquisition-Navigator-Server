import { Listing } from "../models/Listing.js";
import { rankListingsForBuyer } from "../services/matching.service.js";

export async function getRecommendations(req, res, next) {
  try {
    const prefs = req.user.searchPreferences || {};
    const hasPrefs =
      (prefs.industries?.length ?? 0) > 0 ||
      (prefs.countries?.length ?? 0) > 0 ||
      prefs.minRevenue != null ||
      prefs.maxRevenue != null ||
      prefs.minAskingPrice != null ||
      prefs.maxAskingPrice != null ||
      (prefs.listingTypes?.length ?? 0) > 0;

    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);

    if (!hasPrefs) {
      const listings = await Listing.find({ status: "published" })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return res.json({
        success: true,
        data: listings.map((listing) => ({
          listing,
          score: null,
          breakdown: null,
        })),
      });
    }

    const listings = await Listing.find({ status: "published" }).lean();
    const ranked = rankListingsForBuyer(listings, prefs, { limit });
    res.json({ success: true, data: ranked });
  } catch (e) {
    next(e);
  }
}
