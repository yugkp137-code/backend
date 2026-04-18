import { describe, it, expect } from "vitest";
import {
  dateRangeIncludesBlockedDate,
  generatePriceBreakdown,
  getNights
} from "../src/utils/pricing.js";

describe("pricing utilities", () => {
  it("calculates nights correctly", () => {
    expect(getNights("2026-05-10", "2026-05-13")).toBe(3);
  });

  it("builds full price breakdown", () => {
    const stay = { pricePerNight: 200 };
    const breakdown = generatePriceBreakdown(stay, "2026-05-10", "2026-05-13", 2);
    expect(breakdown.nights).toBe(3);
    expect(breakdown.subtotal).toBe(600);
    expect(breakdown.total).toBeGreaterThan(600);
  });

  it("detects blocked dates", () => {
    const stay = { unavailableDates: ["2026-05-11"] };
    expect(dateRangeIncludesBlockedDate(stay, "2026-05-10", "2026-05-12")).toBe(true);
    expect(dateRangeIncludesBlockedDate(stay, "2026-05-12", "2026-05-14")).toBe(false);
  });
});
