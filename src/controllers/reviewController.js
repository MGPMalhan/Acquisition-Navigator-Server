import { Review } from "../models/Review.js";
import { validationResult } from "express-validator";

// Public route to get approved reviews
export const getApprovedReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ status: "approved" })
      .populate("user", "email profile role")
      .sort({ createdAt: -1 });
    
    res.json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};

// Protected route for users to submit a review
export const createReview = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { quote, rating } = req.body;

    const review = await Review.create({
      user: req.user._id,
      quote,
      rating,
      status: "pending", // Defaults to pending for moderation
    });

    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

// Admin route to get all reviews
export const getAllReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({})
      .populate("user", "email profile role")
      .sort({ createdAt: -1 });
    
    res.json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};

// Admin route to update a review status
export const updateReviewStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    review.status = status;
    await review.save();

    res.json({ success: true, review });
  } catch (error) {
    next(error);
  }
};
