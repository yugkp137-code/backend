import cors from "cors";
import express from "express";
import { requireAuth } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import bookingsRoutes from "./routes/bookings.js";
import notificationsRoutes from "./routes/notifications.js";
import profilesRoutes from "./routes/profiles.js";
import staysRoutes from "./routes/stays.js";

const port = process.env.PORT || 4000;

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/search", staysRoutes); // since search is post to /search
app.use("/api/stays", staysRoutes);
app.use("/api/bookings", requireAuth, bookingsRoutes);
app.use("/api/profile", requireAuth, profilesRoutes);
app.use("/api/notifications", requireAuth, notificationsRoutes);

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

export default app;