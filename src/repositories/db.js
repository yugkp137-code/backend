import Database from "better-sqlite3";
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stays as seedStaysData } from "../data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const databaseFile =
  process.env.NODE_ENV === "test"
    ? ":memory:"
    : path.join(__dirname, "..", "data", "travel.sqlite");

if (databaseFile !== ":memory:") {
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
}

export const db = new Database(databaseFile);

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    stay_id TEXT NOT NULL,
    stay_name TEXT NOT NULL,
    destination TEXT NOT NULL,
    user_email TEXT NOT NULL,
    traveler_name TEXT,
    traveler_phone TEXT,
    check_in TEXT NOT NULL,
    check_out TEXT NOT NULL,
    guests INTEGER NOT NULL,
    status TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_details_json TEXT NOT NULL,
    price_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS profiles (
    email TEXT PRIMARY KEY,
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    preferences_json TEXT NOT NULL DEFAULT '[]',
    emergency_contact TEXT NOT NULL DEFAULT '',
    saved_payment_last4 TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    audience TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stays (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    price_per_night INTEGER NOT NULL,
    rating REAL NOT NULL,
    images_json TEXT NOT NULL,
    image TEXT NOT NULL,
    amenities_json TEXT NOT NULL,
    unavailable_dates_json TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user_email ON sessions(user_email);
  CREATE INDEX IF NOT EXISTS idx_bookings_user_email ON bookings(user_email);
  CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(reference);
  CREATE INDEX IF NOT EXISTS idx_notifications_audience ON notifications(audience);
`);

const parseJson = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
};

const mapUser = (row) =>
  row
    ? {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        passwordSalt: row.password_salt,
        passwordHash: row.password_hash,
        createdAt: row.created_at
      }
    : null;

const mapBooking = (row) =>
  row
    ? {
        id: row.id,
        reference: row.reference,
        stayId: row.stay_id,
        stayName: row.stay_name,
        destination: row.destination,
        userEmail: row.user_email,
        travelerName: row.traveler_name || "",
        travelerPhone: row.traveler_phone || "",
        checkIn: row.check_in,
        checkOut: row.check_out,
        guests: row.guests,
        status: row.status,
        paymentStatus: row.payment_status,
        paymentMethod: row.payment_method,
        paymentDetails: parseJson(row.payment_details_json, {}),
        price: parseJson(row.price_json, {}),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }
    : null;

const mapProfile = (row) =>
  row
    ? {
        email: row.email,
        fullName: row.full_name || "",
        phone: row.phone || "",
        preferences: parseJson(row.preferences_json, []),
        emergencyContact: row.emergency_contact || "",
        savedPaymentLast4: row.saved_payment_last4 || ""
      }
    : null;

const mapNotification = (row) =>
  row
    ? {
        id: row.id,
        message: row.message,
        type: row.type,
        audience: row.audience,
        createdAt: row.created_at
      }
    : null;

const mapStay = (row) =>
  row
    ? {
        id: row.id,
        name: row.name,
        location: row.location,
        pricePerNight: row.price_per_night,
        rating: row.rating,
        images: parseJson(row.images_json, []),
        image: row.image,
        amenities: parseJson(row.amenities_json, []),
        unavailableDates: parseJson(row.unavailable_dates_json, [])
      }
    : null;

const statements = {
  getUserByEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
  insertUser: db.prepare(`
    INSERT INTO users (id, name, email, role, password_salt, password_hash, created_at)
    VALUES (@id, @name, @email, @role, @passwordSalt, @passwordHash, @createdAt)
  `),
  updateUserName: db.prepare("UPDATE users SET name = ? WHERE email = ?"),
  insertSession: db.prepare(`
    INSERT OR REPLACE INTO sessions (token, user_email, created_at)
    VALUES (?, ?, ?)
  `),
  getSessionUser: db.prepare(`
    SELECT users.*
    FROM sessions
    JOIN users ON users.email = sessions.user_email
    WHERE sessions.token = ?
  `),
  deleteSession: db.prepare("DELETE FROM sessions WHERE token = ?"),
  insertBooking: db.prepare(`
    INSERT INTO bookings (
      id,
      reference,
      stay_id,
      stay_name,
      destination,
      user_email,
      traveler_name,
      traveler_phone,
      check_in,
      check_out,
      guests,
      status,
      payment_status,
      payment_method,
      payment_details_json,
      price_json,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @reference,
      @stayId,
      @stayName,
      @destination,
      @userEmail,
      @travelerName,
      @travelerPhone,
      @checkIn,
      @checkOut,
      @guests,
      @status,
      @paymentStatus,
      @paymentMethod,
      @paymentDetailsJson,
      @priceJson,
      @createdAt,
      @updatedAt
    )
  `),
  getBookingById: db.prepare("SELECT * FROM bookings WHERE id = ?"),
  getBookingsByEmail: db.prepare(`
    SELECT *
    FROM bookings
    WHERE user_email = @email
      AND (@reference = '' OR reference LIKE '%' || @reference || '%')
    ORDER BY datetime(created_at) DESC
  `),
  updateBooking: db.prepare(`
    UPDATE bookings
    SET traveler_name = @travelerName,
        traveler_phone = @travelerPhone,
        check_in = @checkIn,
        check_out = @checkOut,
        guests = @guests,
        status = @status,
        payment_status = @paymentStatus,
        payment_method = @paymentMethod,
        payment_details_json = @paymentDetailsJson,
        price_json = @priceJson,
        updated_at = @updatedAt
    WHERE id = @id
  `),
  getProfileByEmail: db.prepare("SELECT * FROM profiles WHERE email = ?"),
  upsertProfile: db.prepare(`
    INSERT INTO profiles (
      email,
      full_name,
      phone,
      preferences_json,
      emergency_contact,
      saved_payment_last4
    ) VALUES (
      @email,
      @fullName,
      @phone,
      @preferencesJson,
      @emergencyContact,
      @savedPaymentLast4
    )
    ON CONFLICT(email) DO UPDATE SET
      full_name = excluded.full_name,
      phone = excluded.phone,
      preferences_json = excluded.preferences_json,
      emergency_contact = excluded.emergency_contact,
      saved_payment_last4 = excluded.saved_payment_last4
  `),
  insertNotification: db.prepare(`
    INSERT INTO notifications (id, message, type, audience, created_at)
    VALUES (?, ?, ?, ?, ?)
  `),
  deleteOldNotifications: db.prepare(`
    DELETE FROM notifications
    WHERE id NOT IN (
      SELECT id
      FROM notifications
      ORDER BY datetime(created_at) DESC, id DESC
      LIMIT 200
    )
  `),
  getNotificationsByAudience: db.prepare(`
    SELECT *
    FROM notifications
    WHERE audience = 'all' OR audience = ?
    ORDER BY datetime(created_at) DESC, id DESC
    LIMIT ?
  `),
  getAllStays: db.prepare("SELECT * FROM stays"),
  getStayById: db.prepare("SELECT * FROM stays WHERE id = ?"),
  insertStay: db.prepare(`
    INSERT INTO stays (
      id,
      name,
      location,
      price_per_night,
      rating,
      images_json,
      image,
      amenities_json,
      unavailable_dates_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
};

export function getUserByEmail(email) {
  return mapUser(statements.getUserByEmail.get(email));
}

export function insertUser(user) {
  statements.insertUser.run(user);
  return getUserByEmail(user.email);
}

export function updateUserName(email, name) {
  statements.updateUserName.run(name, email);
  return getUserByEmail(email);
}

export function insertSession(token, email, createdAt) {
  statements.insertSession.run(token, email, createdAt);
}

export function getUserByToken(token) {
  return mapUser(statements.getSessionUser.get(token));
}

export function deleteSession(token) {
  statements.deleteSession.run(token);
}

export function insertBooking(booking) {
  statements.insertBooking.run({
    ...booking,
    paymentDetailsJson: JSON.stringify(booking.paymentDetails || {}),
    priceJson: JSON.stringify(booking.price || {})
  });
  return getBookingById(booking.id);
}

export function getBookingById(id) {
  return mapBooking(statements.getBookingById.get(id));
}

export function getBookingsByEmail(email, reference = "") {
  return statements.getBookingsByEmail
    .all({ email, reference })
    .map((row) => mapBooking(row));
}

export function updateBooking(booking) {
  statements.updateBooking.run({
    ...booking,
    paymentDetailsJson: JSON.stringify(booking.paymentDetails || {}),
    priceJson: JSON.stringify(booking.price || {})
  });
  return getBookingById(booking.id);
}

export function getProfileByEmail(email) {
  return mapProfile(statements.getProfileByEmail.get(email));
}

export function upsertProfile(profile) {
  statements.upsertProfile.run({
    ...profile,
    preferencesJson: JSON.stringify(profile.preferences || [])
  });
  return getProfileByEmail(profile.email);
}

export function insertNotification(notification) {
  statements.insertNotification.run(
    notification.id,
    notification.message,
    notification.type,
    notification.audience,
    notification.createdAt
  );
  statements.deleteOldNotifications.run();
}

export function getNotificationsByAudience(audience, limit = 30) {
  return statements.getNotificationsByAudience
    .all(audience, limit)
    .map((row) => mapNotification(row));
}

export function getAllStays() {
  return statements.getAllStays.all().map((row) => mapStay(row));
}

export function getStayById(id) {
  return mapStay(statements.getStayById.get(id));
}

export function insertStay(stay) {
  statements.insertStay.run(
    stay.id,
    stay.name,
    stay.location,
    stay.pricePerNight,
    stay.rating,
    JSON.stringify(stay.images || []),
    stay.image,
    JSON.stringify(stay.amenities || []),
    JSON.stringify(stay.unavailableDates || [])
  );
  return getStayById(stay.id);
}

// Seed users if not exists
const seedUsers = () => {
  if (getUserByEmail("demo@travel.com") === null) {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync("demo1234", Buffer.from(salt, "hex"), 64).toString("hex");
    insertUser({
      id: randomBytes(16).toString("hex"),
      name: "Demo User",
      email: "demo@travel.com",
      role: "user",
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString()
    });
  }
};

// Seed stays if not exists
const seedStays = () => {
  if (process.env.NODE_ENV !== "test" && statements.getAllStays.all().length === 0) {
    seedStaysData.forEach(stay => insertStay(stay));
  }
};

seedUsers();
seedStays();
