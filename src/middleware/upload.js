import fs from "fs";
import path from "path";
import multer from "multer";

export function createUploadMiddleware(subDir = "listings") {
  const base = process.env.UPLOAD_DIR || "uploads";
  const dir = path.join(base, subDir);
  fs.mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      cb(null, `${Date.now()}-${safe}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
  });
}
