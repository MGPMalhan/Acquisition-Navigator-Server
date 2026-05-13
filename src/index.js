import "dotenv/config";
import { createServer } from "http";
import { connectDb } from "./config/db.js";
import { createApp } from "./app.js";
import { seedAdmin } from "./utils/seedAdmin.js";
import { setupSocket } from "./socket.js";

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in environment");
  process.exit(1);
}
if (!process.env.JWT_SECRET && process.env.NODE_ENV === "production") {
  console.error("Missing JWT_SECRET in production");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.warn("JWT_SECRET not set — using insecure dev default");
  process.env.JWT_SECRET = "dev-only-change-me";
}

const app = createApp();
const httpServer = createServer(app);
setupSocket(httpServer, app);

await connectDb(MONGODB_URI);
await seedAdmin();
httpServer.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
