// Notification service
export function sendNotification(type, message, audience, userEmail = null) {
  // Mock notification sending
  console.log(`Sending ${type} notification to ${audience}: ${message}`);
  if (userEmail) {
    console.log(`Specific user: ${userEmail}`);
  }
  return {
    id: `notif_${Date.now()}`,
    type,
    message,
    audience,
    userEmail,
    sentAt: new Date().toISOString()
  };
}

export function sendBookingConfirmation(booking) {
  return sendNotification(
    "booking",
    `Your booking ${booking.reference} has been confirmed!`,
    "user",
    booking.userEmail
  );
}

export function sendPaymentReminder(booking) {
  return sendNotification(
    "payment",
    `Payment reminder for booking ${booking.reference}`,
    "user",
    booking.userEmail
  );
}