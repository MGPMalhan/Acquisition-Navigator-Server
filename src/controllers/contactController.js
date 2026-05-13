import { validationResult } from "express-validator";
import { ContactSubmission } from "../models/ContactSubmission.js";

export async function submitContact(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { name, email, message } = req.body;
    await ContactSubmission.create({
      name,
      email,
      message,
      meta: { ip: req.ip, userAgent: req.get("user-agent") },
    });
    res.status(201).json({ success: true, message: "Received" });
  } catch (e) {
    next(e);
  }
}
