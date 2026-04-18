// Payment service
export function processPayment(amount, method, details) {
  // Mock payment processing
  if (method === "card") {
    const { cardNumber, expiry, cvv } = details;
    if (!cardNumber || !expiry || !cvv) {
      throw new Error("Card details are required");
    }
    // Simulate payment processing
    return {
      status: "paid",
      transactionId: `txn_${Date.now()}`,
      amount,
      method,
      last4: cardNumber.slice(-4)
    };
  } else if (method === "paypal") {
    const { paypalEmail } = details;
    if (!paypalEmail) {
      throw new Error("PayPal email is required");
    }
    return {
      status: "paid",
      transactionId: `txn_${Date.now()}`,
      amount,
      method,
      paypalEmail
    };
  } else {
    throw new Error("Unsupported payment method");
  }
}

export function refundPayment(transactionId, amount) {
  // Mock refund processing
  return {
    status: "refunded",
    transactionId,
    amount,
    refundedAt: new Date().toISOString()
  };
}