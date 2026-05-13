import { validationResult } from "express-validator";
import { Listing } from "../models/Listing.js";
import { ContactSubmission } from "../models/ContactSubmission.js";
import { ApiError } from "../utils/ApiError.js";
import { computeListingValuation } from "../services/valuation.service.js";

function parseNum(v) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export async function createListing(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const body = req.body;
    if (body.listingType === "share" && body.equityOfferedPercent == null) {
      throw new ApiError(400, "equityOfferedPercent required for share listings");
    }

    const listing = await Listing.create({
      seller: req.user._id,
      listingType: body.listingType,
      status: body.status || "draft",
      title: body.title,
      description: body.description,
      detailedInformation: body.detailedInformation || "",
      coverImagePath: body.coverImagePath,
      industry: body.industry,
      lifecycleStage: body.lifecycleStage,
      scalability: body.scalability,
      location: body.location || {},
      financials: body.financials || {},
      askingPriceMin: body.askingPriceMin,
      askingPriceMax: body.askingPriceMax,
      equityOfferedPercent: body.equityOfferedPercent,
      tourUrl: body.tourUrl,
    });

    res.status(201).json({ success: true, listing });
  } catch (e) {
    next(e);
  }
}

export async function listListings(req, res, next) {
  try {
    const mine = req.query.mine === "true" || req.query.mine === "1";
    if (mine && !req.user) {
      throw new ApiError(401, "Authentication required for seller listings");
    }

    const q = { status: "published" };
    const and = [];

    if (req.user && mine) {
      delete q.status;
      q.seller = req.user._id;
    }

    if (req.query.status) q.status = req.query.status;
    if (req.query.industry) q.industry = new RegExp(req.query.industry, "i");
    if (req.query.listingType) q.listingType = req.query.listingType;
    if (req.query.country)
      q["location.country"] = new RegExp(`^${req.query.country}$`, "i");
    if (req.query.city) q["location.city"] = new RegExp(req.query.city, "i");
    if (req.query.lifecycleStage) q.lifecycleStage = req.query.lifecycleStage;

    const minRev = parseNum(req.query.minRevenue);
    const maxRev = parseNum(req.query.maxRevenue);
    if (minRev != null || maxRev != null) {
      q["financials.annualRevenue"] = {};
      if (minRev != null) q["financials.annualRevenue"].$gte = minRev;
      if (maxRev != null) q["financials.annualRevenue"].$lte = maxRev;
    }

    const minP = parseNum(req.query.minAskingPrice);
    const maxP = parseNum(req.query.maxAskingPrice);
    if (minP != null) {
      and.push({
        $or: [
          { askingPriceMax: { $gte: minP } },
          { askingPriceMin: { $gte: minP } },
        ],
      });
    }
    if (maxP != null) {
      and.push({
        $or: [
          { askingPriceMin: { $lte: maxP } },
          { askingPriceMax: { $lte: maxP } },
        ],
      });
    }

    if (req.query.search) {
      const s = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      and.push({
        $or: [
          { title: new RegExp(s, "i") },
          { description: new RegExp(s, "i") },
        ],
      });
    }

    if (and.length) q.$and = and;

    let query = Listing.find(q)
      .populate("seller", "email profile role")
      .sort({ createdAt: -1 });

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      query.skip(skip).limit(limit).lean(),
      Listing.countDocuments(q),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (e) {
    next(e);
  }
}

export async function getListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      "seller",
      "email profile role"
    );
    if (!listing) throw new ApiError(404, "Listing not found");
    const uid = req.user?._id?.toString();
    const sellerId = listing.seller?._id?.toString() || listing.seller?.toString();
    const isOwner = uid && sellerId && uid === sellerId;
    const isAdmin = req.user?.role === "admin";
    if (listing.status !== "published" && !isOwner && !isAdmin) {
      throw new ApiError(404, "Listing not found");
    }
    res.json({ success: true, listing });
  } catch (e) {
    next(e);
  }
}

export async function patchListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      throw new ApiError(403, "Not allowed to edit this listing");
    }

    const allowed = [
      "title",
      "description",
      "detailedInformation",
      "coverImagePath",
      "industry",
      "lifecycleStage",
      "scalability",
      "location",
      "financials",
      "askingPriceMin",
      "askingPriceMax",
      "equityOfferedPercent",
      "tourUrl",
      "status",
      "listingType",
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) listing[key] = req.body[key];
    }
    if (listing.listingType === "share" && listing.equityOfferedPercent == null) {
      throw new ApiError(400, "equityOfferedPercent required for share listings");
    }
    await listing.save();
    res.json({ success: true, listing });
  } catch (e) {
    next(e);
  }
}

export async function deleteListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (listing.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      throw new ApiError(403, "Not allowed to delete this listing");
    }
    await listing.deleteOne();
    res.json({ success: true, message: "Deleted" });
  } catch (e) {
    next(e);
  }
}

export async function recalculateValuation(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new ApiError(404, "Listing not found");
    const sde = listing.financials?.sde;
    if (sde == null || sde <= 0) {
      throw new ApiError(400, "Listing must have positive SDE for valuation");
    }
    const result = computeListingValuation({
      industry: listing.industry,
      sde,
      growthRatePercent: listing.financials?.growthRatePercent ?? 0,
    });
    listing.valuation = {
      ...result,
      computedAt: new Date(),
    };
    await listing.save();
    res.json({ success: true, valuation: listing.valuation });
  } catch (e) {
    next(e);
  }
}

export async function trackView(req, res, next) {
  try {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewsCount: 1 } },
      { new: true }
    );
    if (!listing) throw new ApiError(404, "Listing not found");
    res.json({ success: true, viewsCount: listing.viewsCount });
  } catch (e) {
    next(e);
  }
}

export async function submitListingInquiry(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.status !== "published") {
      throw new ApiError(404, "Listing not found");
    }
    const { firstName, lastName, email, phone, subject, message } = req.body;
    const name = `${String(firstName).trim()} ${String(lastName).trim()}`.trim();
    const subj = subject?.trim() || "Interested in this listing";
    const fullMessage = [
      `Subject: ${subj}`,
      phone ? `Phone: ${phone}` : null,
      `Listing: ${listing.title} (${listing._id})`,
      "",
      String(message).trim(),
    ]
      .filter(Boolean)
      .join("\n");

    await ContactSubmission.create({
      name,
      email: String(email).toLowerCase().trim(),
      message: fullMessage,
      meta: {
        listingId: listing._id.toString(),
        phone: phone?.trim(),
        subject: subj,
      },
    });
    res.status(201).json({ success: true, message: "Received" });
  } catch (e) {
    next(e);
  }
}
