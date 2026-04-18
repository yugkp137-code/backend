import express from "express";
import { destinations } from "../data.js";
import { getAllStays, getStayById } from "../repositories/db.js";
import { dateRangeIncludesBlockedDate, generatePriceBreakdown, getNights } from "../utils/pricing.js";

const router = express.Router();

// Search stays
router.post("/search", (req, res) => {
  const {
    destination = "",
    checkIn,
    checkOut,
    guests = 1,
    page = 1,
    limit = 6,
    minPrice = 0,
    maxPrice = Number.MAX_SAFE_INTEGER,
    minRating = 0,
    sort = "recommended"
  } = req.body ?? {};
  const query = String(destination).trim().toLowerCase();
  const safeGuests = Math.max(1, Number(guests) || 1);
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(24, Math.max(1, Number(limit) || 6));
  const safeMinPrice = Math.max(0, Number(minPrice) || 0);
  const safeMaxPrice = Number(maxPrice) || Number.MAX_SAFE_INTEGER;
  const safeMinRating = Math.max(0, Number(minRating) || 0);
  const nights = getNights(checkIn, checkOut);

  if ((checkIn || checkOut) && nights <= 0) {
    return res.status(400).json({
      ok: false,
      message: "Check-out must be after check-in"
    });
  }

  const matchedDestinations = destinations.filter((item) =>
    item.toLowerCase().includes(query)
  );

  const filtered = getAllStays()
    .filter((stay) => {
      if (query) {
        const match =
          stay.name.toLowerCase().includes(query) || stay.location.toLowerCase().includes(query);
        if (!match) return false;
      }
      if (stay.pricePerNight < safeMinPrice || stay.pricePerNight > safeMaxPrice) return false;
      if (stay.rating < safeMinRating) return false;
      if (nights > 0 && dateRangeIncludesBlockedDate(stay, checkIn, checkOut)) return false;
      return true;
    })
    .map((stay) => ({
      ...stay,
      price: generatePriceBreakdown(stay, checkIn, checkOut, safeGuests)
    }));

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "price-low") return a.pricePerNight - b.pricePerNight;
    if (sort === "price-high") return b.pricePerNight - a.pricePerNight;
    if (sort === "rating") return b.rating - a.rating;
    return b.rating * 20 - a.pricePerNight / 20 - (a.rating * 20 - b.pricePerNight / 20);
  });

  const totalStays = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalStays / safeLimit));
  const start = (safePage - 1) * safeLimit;
  const paginated = sorted.slice(start, start + safeLimit);

  res.json({
    ok: true,
    filters: {
      destination: destination.trim(),
      checkIn: checkIn || null,
      checkOut: checkOut || null,
      guests: safeGuests,
      minPrice: safeMinPrice,
      maxPrice: safeMaxPrice,
      minRating: safeMinRating,
      sort
    },
    summary: {
      totalDestinations: matchedDestinations.length,
      totalStays,
      nights
    },
    destinations: matchedDestinations,
    stays: paginated,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalPages,
      totalItems: totalStays
    }
  });
});

// Get stay by id
router.get("/:id", (req, res) => {
  const { id } = req.params;
  const stay = getStayById(id);
  if (!stay) {
    return res.status(404).json({ ok: false, message: "Stay not found" });
  }
  res.json({ ok: true, stay });
});

export default router;