export function getNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = Math.abs(end - start);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export function generatePriceBreakdown(stay, checkIn, checkOut, guests) {
  const nights = getNights(checkIn, checkOut);
  const subtotal = stay.pricePerNight * nights;
  const serviceFee = Math.round(subtotal * 0.05); // 5% service fee
  const guestFee = guests * 2500; // ₹2500 per guest
  const tax = Math.round((subtotal + serviceFee + guestFee) * 0.18); // 18% GST
  const total = subtotal + serviceFee + guestFee + tax;

  return {
    nights,
    subtotal,
    serviceFee,
    guestFee,
    tax,
    total,
    currency: "INR"
  };
}

export function dateRangeIncludesBlockedDate(stay, checkIn, checkOut) {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const blockedDates = stay.unavailableDates || [];

  for (const blockedDate of blockedDates) {
    const date = new Date(blockedDate);
    if (date >= checkInDate && date < checkOutDate) {
      return true;
    }
  }

  return false;
}