import { deleteSession, getUserByToken } from "../repositories/db.js";

const getTokenFromRequest = (req) => {
  const header = String(req.get("authorization") || "");
  if (!header.startsWith("Bearer ")) return "";
  return header.slice(7).trim();
};

export const requireAuth = (req, res, next) => {
  const token = getTokenFromRequest(req);
  const user = token ? getUserByToken(token) : null;

  if (!token || !user) {
    if (token) deleteSession(token);
    return res.status(401).json({ ok: false, message: "Authentication required" });
  }

  req.authToken = token;
  req.user = user;
  return next();
};