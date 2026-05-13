import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function userResponse(user) {
  return {
    id: user._id,
    email: user.email,
    role: user.role,
    profile: user.profile,
    searchPreferences: user.searchPreferences,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { email, password, role, fullName, phone, nicOrPassport } = req.body;
    if (role === "admin") throw new ApiError(403, "Cannot self-register as admin");

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new ApiError(409, "Email already registered");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email,
      passwordHash,
      role,
      profile: { fullName, phone, nicOrPassport },
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      token,
      user: userResponse(user),
    });
  } catch (e) {
    next(e);
  }
}

export async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+passwordHash"
    );
    if (!user) throw new ApiError(401, "Invalid email or password");

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new ApiError(401, "Invalid email or password");

    const token = signToken(user);
    user.passwordHash = undefined;
    res.json({
      success: true,
      token,
      user: userResponse(user),
    });
  } catch (e) {
    next(e);
  }
}

export async function me(req, res, next) {
  try {
    res.json({ success: true, user: userResponse(req.user) });
  } catch (e) {
    next(e);
  }
}
