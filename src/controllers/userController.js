import { validationResult } from "express-validator";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

export async function uploadMyAvatar(req, res, next) {
  try {
    if (!req.file) throw new ApiError(400, "Image file required");
    if (typeof req.file.mimetype !== "string" || !req.file.mimetype.startsWith("image/")) {
      throw new ApiError(400, "Only image files are allowed");
    }

    // Exposed via express static at /uploads
    const publicPath = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { "profile.avatarUrl": publicPath } },
      { new: true }
    );

    res.status(201).json({
      success: true,
      avatarUrl: user?.profile?.avatarUrl || publicPath,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        profile: user.profile,
        searchPreferences: user.searchPreferences,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function updateMe(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const {
      fullName,
      phone,
      nicOrPassport,
      address,
      aboutMe,
      acquisitionTarget,
      skillset,
      socialLinks,
      linkedin,
      facebook,
      instagram,
      twitter,
    } = req.body;
    const updates = {};
    if (fullName !== undefined) updates["profile.fullName"] = fullName;
    if (phone !== undefined) updates["profile.phone"] = phone;
    if (nicOrPassport !== undefined) updates["profile.nicOrPassport"] = nicOrPassport;
    if (address !== undefined) updates["profile.address"] = address;
    if (aboutMe !== undefined) updates["profile.aboutMe"] = aboutMe;
    if (acquisitionTarget !== undefined) updates["profile.acquisitionTarget"] = acquisitionTarget;
    if (skillset !== undefined) updates["profile.skillset"] = skillset;

    // Accept social links either as `socialLinks: { ... }` or flat fields.
    const links = socialLinks && typeof socialLinks === "object" ? socialLinks : {};
    const linkUpdates = {
      linkedin: linkedin ?? links.linkedin,
      facebook: facebook ?? links.facebook,
      instagram: instagram ?? links.instagram,
      twitter: twitter ?? links.twitter,
    };
    for (const [k, v] of Object.entries(linkUpdates)) {
      if (v !== undefined) updates[`profile.socialLinks.${k}`] = v;
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, {
      new: true,
    });
    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        profile: user.profile,
        searchPreferences: user.searchPreferences,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function updateSearchPreferences(req, res, next) {
  try {
    const prefs = req.body;
    if (!prefs || typeof prefs !== "object") {
      throw new ApiError(400, "Invalid preferences body");
    }
    const allowed = [
      "industries",
      "countries",
      "regions",
      "minRevenue",
      "maxRevenue",
      "minAskingPrice",
      "maxAskingPrice",
      "listingTypes",
      "lifecycleStages",
      "scalabilityTags",
    ];
    const clean = {};
    for (const key of allowed) {
      if (prefs[key] !== undefined) clean[key] = prefs[key];
    }
    const user = await User.findById(req.user._id);
    user.searchPreferences = user.searchPreferences || {};
    Object.assign(user.searchPreferences, clean);
    await user.save();
    res.json({ success: true, searchPreferences: user.searchPreferences });
  } catch (e) {
    next(e);
  }
}
