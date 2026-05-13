import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import { errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import listingRoutes from "./routes/listing.routes.js";
import dealRoutes from "./routes/deal.routes.js";
import messageRoutes from "./routes/message.routes.js";
import favoriteRoutes from "./routes/favorite.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import calculatorRoutes from "./routes/calculator.routes.js";
import recommendationRoutes from "./routes/recommendation.routes.js";
import reviewRoutes from "./routes/reviewRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(
    cors({
      origin: process.env.CLIENT_URL || "*",
      credentials: true,
    })
  );
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(express.json({ limit: "1mb" }));

  const uploadDir = process.env.UPLOAD_DIR || "uploads";
  app.use(
    "/uploads",
    express.static(path.join(process.cwd(), uploadDir))
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "acquisition-navigator-api" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/listings", listingRoutes);
  app.use("/api/deals", dealRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/favorites", favoriteRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/calculators", calculatorRoutes);
  app.use("/api/recommendations", recommendationRoutes);
  app.use("/api/reviews", reviewRoutes);

  app.use(errorHandler);
  return app;
}
