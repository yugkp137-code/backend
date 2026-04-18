import express from "express";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import {
    deleteSession,
    getUserByEmail,
    getUserByToken,
    insertSession,
    insertUser,
    updateUserName
} from "../repositories/db.js";

const router = express.Router();

// Login
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      ok: false,
      message: "Email and password are required"
    });
  }

  const user = getUserByEmail(email);
  if (!user) {
    return res.status(401).json({
      ok: false,
      message: "Invalid email or password"
    });
  }

  const [salt, key] = [user.passwordSalt, user.passwordHash].map((v) =>
    Buffer.from(v, "hex")
  );
  const hashedBuffer = scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(user.passwordHash, "hex");
  const match = timingSafeEqual(hashedBuffer, keyBuffer);
  if (!match) {
    return res.status(401).json({
      ok: false,
      message: "Invalid email or password"
    });
  }

  const token = randomBytes(32).toString("hex");
  insertSession(token, user.email, new Date().toISOString());
  res.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token
  });
});

// Register
router.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({
      ok: false,
      message: "Name, email, and password are required"
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      ok: false,
      message: "Password must be at least 8 characters"
    });
  }

  const existing = getUserByEmail(email);
  if (existing) {
    return res.status(409).json({
      ok: false,
      message: "User already exists"
    });
  }

  const salt = randomBytes(16);
  const hashed = scryptSync(password, salt, 64);
  const user = insertUser({
    id: randomBytes(16).toString("hex"),
    name,
    email,
    role: "user",
    passwordSalt: salt.toString("hex"),
    passwordHash: hashed.toString("hex"),
    createdAt: new Date().toISOString()
  });

  const token = randomBytes(32).toString("hex");
  insertSession(token, user.email, new Date().toISOString());
  res.status(201).json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token
  });
});

// Logout
router.post("/logout", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    deleteSession(token);
  }
  res.json({ ok: true });
});

// Me
router.get("/me", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  res.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Update profile
router.patch("/me", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const { name } = req.body;
  if (!name) {
    return res.status(400).json({
      ok: false,
      message: "Name is required"
    });
  }

  updateUserName(user.email, name);
  res.json({ ok: true });
});

export default router;