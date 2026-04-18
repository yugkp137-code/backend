import express from "express";
import { randomBytes } from "node:crypto";
import { getNotificationsByAudience, insertNotification } from "../repositories/db.js";

const router = express.Router();

// Get notifications
router.get("/", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = req.user;
  const { limit = 30 } = req.query;
  const notifications = getNotificationsByAudience(user.role, limit);
  res.json({ ok: true, notifications });
});

// Create notification (admin only)
router.post("/", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = req.user;
  if (user.role !== "admin") {
    return res.status(403).json({
      ok: false,
      message: "Forbidden"
    });
  }

  const { message, type, audience } = req.body;
  if (!message || !type || !audience) {
    return res.status(400).json({
      ok: false,
      message: "Message, type, and audience are required"
    });
  }

  const notification = {
    id: randomBytes(16).toString("hex"),
    message,
    type,
    audience,
    createdAt: new Date().toISOString()
  };

  insertNotification(notification);
  res.status(201).json({ ok: true, notification });
});

export default router;