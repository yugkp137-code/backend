import express from "express";
import { randomBytes } from "node:crypto";
import {
    getBookingById,
    getBookingsByEmail,
    getStayById,
    insertBooking,
    updateBooking
} from "../repositories/db.js";
import { dateRangeIncludesBlockedDate, generatePriceBreakdown, getNights } from "../utils/pricing.js";

const router = express.Router();

// Get bookings
router.get("/", (req, res) => {
  const user = req.user;
  const { reference = "" } = req.query;
  const bookings = getBookingsByEmail(user.email, reference);
  res.json({ ok: true, bookings });
});

// Get booking by id
router.get("/:id", (req, res) => {
  const user = req.user;
  const { id } = req.params;
  const booking = getBookingById(id);
  if (!booking || booking.userEmail !== user.email) {
    return res.status(404).json({ ok: false, message: "Booking not found" });
  }
  res.json({ ok: true, booking });
});

// Create booking
router.post("/", (req, res) => {
  const user = req.user;
  const {
    stayId,
    checkIn,
    checkOut,
    guests,
    travelerName,
    travelerPhone,
    paymentMethod,
    paymentDetails
  } = req.body;

  if (!stayId || !checkIn || !checkOut || !guests || !paymentMethod) {
    return res.status(400).json({
      ok: false,
      message: "Stay ID, check-in, check-out, guests, and payment method are required"
    });
  }

  const stay = getStayById(stayId);
  if (!stay) {
    return res.status(404).json({ ok: false, message: "Stay not found" });
  }

  const nights = getNights(checkIn, checkOut);
  if (nights <= 0) {
    return res.status(400).json({
      ok: false,
      message: "Check-out must be after check-in"
    });
  }

  if (dateRangeIncludesBlockedDate(stay, checkIn, checkOut)) {
    return res.status(400).json({
      ok: false,
      message: "Stay is not available for the selected dates"
    });
  }

  const price = generatePriceBreakdown(stay, checkIn, checkOut, guests);
  const booking = insertBooking({
    id: randomBytes(16).toString("hex"),
    reference: `TRV-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`,
    stayId,
    stayName: stay.name,
    destination: stay.location,
    userEmail: user.email,
    travelerName: travelerName || "",
    travelerPhone: travelerPhone || "",
    checkIn,
    checkOut,
    guests,
    status: "confirmed",
    paymentStatus: "paid",
    paymentMethod,
    paymentDetails: paymentDetails || {},
    price,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  res.status(201).json({ ok: true, booking });
});

// Update booking
router.patch("/:id", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized"
    });
  }

  const user = req.user;
  const { id } = req.params;
  const booking = getBookingById(id);
  if (!booking || booking.userEmail !== user.email) {
    return res.status(404).json({ ok: false, message: "Booking not found" });
  }

  const {
    travelerName,
    travelerPhone,
    checkIn,
    checkOut,
    guests,
    status,
    paymentStatus,
    paymentMethod,
    paymentDetails
  } = req.body;

  if (checkIn && checkOut) {
    const nights = getNights(checkIn, checkOut);
    if (nights <= 0) {
      return res.status(400).json({
        ok: false,
        message: "Check-out must be after check-in"
      });
    }

    const stay = getStayById(booking.stayId);
    if (stay && dateRangeIncludesBlockedDate(stay, checkIn, checkOut)) {
      return res.status(400).json({
        ok: false,
        message: "Stay is not available for the selected dates"
      });
    }
  }

  const updatedBooking = updateBooking({
    ...booking,
    travelerName: travelerName ?? booking.travelerName,
    travelerPhone: travelerPhone ?? booking.travelerPhone,
    checkIn: checkIn ?? booking.checkIn,
    checkOut: checkOut ?? booking.checkOut,
    guests: guests ?? booking.guests,
    status: status ?? booking.status,
    paymentStatus: paymentStatus ?? booking.paymentStatus,
    paymentMethod: paymentMethod ?? booking.paymentMethod,
    paymentDetails: paymentDetails ?? booking.paymentDetails,
    updatedAt: new Date().toISOString()
  });

  res.json({ ok: true, booking: updatedBooking });
});

export default router;