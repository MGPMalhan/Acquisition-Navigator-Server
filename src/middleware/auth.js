import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

function getToken(req) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

export function authenticate(required = true) {
  return async (req, res, next) => {
    try {
      const token = getToken(req);
      if (!token) {
        if (!required) {
          req.user = null;
          return next();
        }
        throw new ApiError(401, "Authentication required");
      }
      const secret = process.env.JWT_SECRET;
      if (!secret) throw new ApiError(500, "Server missing JWT_SECRET");
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.sub);
      if (!user) throw new ApiError(401, "User not found");
      req.user = user;
      req.token = token;
      next();
    } catch (e) {
      if (e instanceof ApiError) return next(e);
      if (e.name === "JsonWebTokenError" || e.name === "TokenExpiredError") {
        return next(new ApiError(401, "Invalid or expired token"));
      }
      next(e);
    }
  };
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, "Authentication required"));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Insufficient permissions"));
    }
    next();
  };
}
