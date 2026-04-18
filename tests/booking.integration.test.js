import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/server.js";

describe("booking lifecycle integration", () => {
  it("creates, fetches and cancels a booking", async () => {
    const authResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: "demo@travel.com",
        password: "demo1234"
      });

    expect(authResponse.statusCode).toBe(200);
    const token = authResponse.body.token;

    const createResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        stayId: "oceanview-villa",
        checkIn: "2026-06-20",
        checkOut: "2026-06-23",
        guests: 2,
        paymentMethod: "card",
        payment: {
          cardNumber: "4242424242424242",
          cvv: "123"
        }
      });

    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.body.ok).toBe(true);
    expect(createResponse.body.booking.paymentMethod).toBe("card");
    const bookingId = createResponse.body.booking.id;

    const listResponse = await request(app)
      .get("/api/bookings")
      .set("Authorization", `Bearer ${token}`)
      .query({ email: "demo@travel.com" });
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.bookings.length).toBeGreaterThan(0);

    const cancelResponse = await request(app)
      .patch(`/api/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ action: "cancel" });
    expect(cancelResponse.statusCode).toBe(200);
    expect(cancelResponse.body.booking.status).toBe("cancelled");
  });
});
