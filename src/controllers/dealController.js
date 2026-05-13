import { validationResult } from "express-validator";
import { Deal, PIPELINE_KEYS } from "../models/Deal.js";
import { Listing } from "../models/Listing.js";
import { ApiError } from "../utils/ApiError.js";

export async function createDeal(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const listing = await Listing.findById(req.body.listingId);
    if (!listing) throw new ApiError(404, "Listing not found");
    if (listing.status !== "published") {
      throw new ApiError(400, "Can only start acquisition on published listings");
    }
    if (listing.seller.toString() === req.user._id.toString()) {
      throw new ApiError(400, "Cannot acquire your own listing");
    }

    const deal = await Deal.create({
      listing: listing._id,
      buyer: req.user._id,
      seller: listing.seller,
      pipelineStep: 1,
      status: "active",
    });

    const populated = await Deal.findById(deal._id)
      .populate("listing")
      .populate("buyer", "email profile")
      .populate("seller", "email profile");

    res.status(201).json({ success: true, deal: populated });
  } catch (e) {
    if (e.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have an acquisition record for this listing",
      });
    }
    next(e);
  }
}

export async function listDeals(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === "buyer") filter.buyer = req.user._id;
    else if (req.user.role === "seller") filter.seller = req.user._id;
    else if (req.user.role === "admin") {
      /* no filter */
    } else {
      throw new ApiError(403, "Invalid role");
    }

    const deals = await Deal.find(filter)
      .populate("listing")
      .populate("buyer", "email profile")
      .populate("seller", "email profile")
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, data: deals });
  } catch (e) {
    next(e);
  }
}

export async function getDeal(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id)
      .populate("listing")
      .populate("buyer", "email profile")
      .populate("seller", "email profile");
    if (!deal) throw new ApiError(404, "Deal not found");

    const uid = req.user._id.toString();
    if (
      req.user.role !== "admin" &&
      deal.buyer._id.toString() !== uid &&
      deal.seller._id.toString() !== uid
    ) {
      throw new ApiError(403, "Not allowed to view this deal");
    }

    res.json({ success: true, deal });
  } catch (e) {
    next(e);
  }
}

export async function patchDeal(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal) throw new ApiError(404, "Deal not found");

    const uid = req.user._id.toString();
    const isParty =
      deal.buyer.toString() === uid || deal.seller.toString() === uid;
    if (req.user.role !== "admin" && !isParty) {
      throw new ApiError(403, "Not allowed");
    }

    if (req.body.status) deal.status = req.body.status;
    
    // When marking as completed, set the date for step 5 if not set
    if (req.body.status === "completed") {
      if (!deal.stepDates) deal.stepDates = new Map();
      if (!deal.stepDates.get("5")) deal.stepDates.set("5", new Date());
    }

    if (req.body.pipelineStep != null) {
      const step = Number(req.body.pipelineStep);
      if (step < 1 || step > PIPELINE_KEYS.length) {
        throw new ApiError(400, "Invalid pipeline step");
      }
      
      if (step > deal.pipelineStep) {
        if (!deal.stepDates) deal.stepDates = new Map();
        for (let i = deal.pipelineStep; i < step; i++) {
          deal.stepDates.set(String(i), new Date());
        }
      }
      
      deal.pipelineStep = step;
    }
    await deal.save();
    res.json({ success: true, deal });
  } catch (e) {
    next(e);
  }
}

export async function addTask(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal) throw new ApiError(404, "Deal not found");
    await ensureDealParty(req, deal);

    deal.tasks.push({
      title: req.body.title,
      status: req.body.status || "not_completed",
      order: req.body.order ?? deal.tasks.length,
    });
    await deal.save();
    res.status(201).json({ success: true, deal });
  } catch (e) {
    next(e);
  }
}

export async function patchTask(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal) throw new ApiError(404, "Deal not found");
    await ensureDealParty(req, deal);

    const task = deal.tasks.id(req.params.taskId);
    if (!task) throw new ApiError(404, "Task not found");
    if (req.body.title != null) task.title = req.body.title;
    if (req.body.status != null) task.status = req.body.status;
    if (req.body.order != null) task.order = req.body.order;
    await deal.save();
    res.json({ success: true, deal });
  } catch (e) {
    next(e);
  }
}

export async function addNote(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal) throw new ApiError(404, "Deal not found");
    await ensureDealParty(req, deal);

    deal.notes.push({ author: req.user._id, body: req.body.body });
    await deal.save();
    const populated = await Deal.findById(deal._id)
      .populate("notes.author", "email profile")
      .populate("listing")
      .populate("buyer", "email profile")
      .populate("seller", "email profile");
    res.status(201).json({ success: true, deal: populated });
  } catch (e) {
    next(e);
  }
}

async function ensureDealParty(req, deal) {
  const uid = req.user._id.toString();
  const isParty =
    deal.buyer.toString() === uid || deal.seller.toString() === uid;
  if (req.user.role !== "admin" && !isParty) {
    throw new ApiError(403, "Not allowed");
  }
}
