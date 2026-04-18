import express from "express";
import { getProfileByEmail, upsertProfile } from "../repositories/db.js";

const router = express.Router();

// Get profile
router.get("/", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = req.user;
  const profile = getProfileByEmail(user.email) || {
    email: user.email,
    fullName: "",
    phone: "",
    preferences: [],
    emergencyContact: "",
    savedPaymentLast4: ""
  };
  res.json({ ok: true, profile });
});

// Update profile
router.put("/", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = req.user;
  const {
    fullName,
    phone,
    preferences,
    emergencyContact,
    savedPaymentLast4
  } = req.body;

  const profile = upsertProfile({
    email: user.email,
    fullName: fullName || "",
    phone: phone || "",
    preferences: preferences || [],
    emergencyContact: emergencyContact || "",
    savedPaymentLast4: savedPaymentLast4 || ""
  });

  res.json({ ok: true, profile });
});

export default router;