import path from "path";
import { MessageThread } from "../models/MessageThread.js";
import { Message } from "../models/Message.js";
import { ApiError } from "../utils/ApiError.js";

function isParticipant(thread, userId) {
  return thread.participants.some((p) => p.toString() === userId.toString());
}

export async function listThreads(req, res, next) {
  try {
    const threads = await MessageThread.find({
      participants: req.user._id,
    })
      .populate("listing", "title industry askingPriceMin askingPriceMax")
      .populate("participants", "email profile")
      .sort({ lastMessageAt: -1 })
      .lean();

    res.json({ success: true, data: threads });
  } catch (e) {
    next(e);
  }
}

export async function createThread(req, res, next) {
  try {
    const { listingId, otherUserId } = req.body;
    if (!otherUserId) throw new ApiError(400, "otherUserId is required");

    const participants = [req.user._id, otherUserId].sort((a, b) =>
      a.toString().localeCompare(b.toString())
    );

    let thread = await MessageThread.findOne({
      participants: { $all: participants, $size: 2 },
      ...(listingId ? { listing: listingId } : {}),
    });

    if (!thread) {
      thread = await MessageThread.create({
        listing: listingId || undefined,
        participants,
      });
    }

    const populated = await MessageThread.findById(thread._id)
      .populate("listing", "title")
      .populate("participants", "email profile");

    res.status(201).json({ success: true, thread: populated });
  } catch (e) {
    next(e);
  }
}

export async function listMessages(req, res, next) {
  try {
    const thread = await MessageThread.findById(req.params.threadId);
    if (!thread) throw new ApiError(404, "Thread not found");
    if (!isParticipant(thread, req.user._id)) {
      throw new ApiError(403, "Not allowed");
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Message.find({ thread: thread._id })
        .populate("sender", "email profile")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({ thread: thread._id }),
    ]);

    res.json({
      success: true,
      data: data.reverse(),
      pagination: { page, limit, total },
    });
  } catch (e) {
    next(e);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const thread = await MessageThread.findById(req.params.threadId);
    if (!thread) throw new ApiError(404, "Thread not found");
    if (!isParticipant(thread, req.user._id)) {
      throw new ApiError(403, "Not allowed");
    }

    const message = await Message.create({
      thread: thread._id,
      sender: req.user._id,
      body: req.body.body || "",
      attachments: req.body.attachments || [],
    });

    thread.lastMessageAt = new Date();
    await thread.save();

    const populated = await Message.findById(message._id).populate(
      "sender",
      "email profile"
    );

    const io = req.app.get("io");
    if (io) {
      io.to(`thread:${thread._id}`).emit("message:new", populated);
    }

    res.status(201).json({ success: true, message: populated });
  } catch (e) {
    next(e);
  }
}

export async function uploadAttachment(req, res, next) {
  try {
    const thread = await MessageThread.findById(req.params.threadId);
    if (!thread) throw new ApiError(404, "Thread not found");
    if (!isParticipant(thread, req.user._id)) {
      throw new ApiError(403, "Not allowed");
    }
    if (!req.file) throw new ApiError(400, "File required");

    const uploadDir = process.env.UPLOAD_DIR || "uploads";
    const relativePath = path
      .relative(process.cwd(), req.file.path)
      .replace(/\\/g, "/");

    res.status(201).json({
      success: true,
      attachment: {
        url: relativePath,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
      },
    });
  } catch (e) {
    next(e);
  }
}
