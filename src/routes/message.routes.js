import { Router } from "express";
import * as message from "../controllers/messageController.js";
import { authenticate } from "../middleware/auth.js";
import { createUploadMiddleware } from "../middleware/upload.js";

const router = Router();
const upload = createUploadMiddleware("messages");

router.use(authenticate(true));

router.get("/threads", message.listThreads);
router.post("/threads", message.createThread);
router.get("/threads/:threadId/messages", message.listMessages);
router.post("/threads/:threadId/messages", message.sendMessage);
router.post("/threads/:threadId/attachments", upload.single("file"), message.uploadAttachment);

export default router;
