
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/module/auth/authRoute.ts
import { Router } from "express";

// src/DB/index.ts
import pg from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET
};
var config_default = config;

// src/DB/index.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: config_default.connection_string
});
var initDb = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'attendee' NOT NULL
                CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    await pool.query(`

            CREATE TABLE IF NOT EXISTS events(
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                date TIMESTAMP NOT NULL,
                location TEXT NOT NULL,
                total_seats INT NOT NULL
                CHECK (total_seats > 0),
                available_seats INT NOT NULL
                CHECK 
                (available_seats >=0 AND available_seats <= total_seats),
                price DECIMAL(10 , 2) NOT NULL
                CHECK (price >= 0),
                organizer_id INT NOT NULL 
                REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        `);
    await pool.query(`

            CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL 
            REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL
            REFERENCES users(id) ON DELETE CASCADE,
            tickets_booked INT NOT NULL 
            CHECK ( tickets_booked > 0),
            total_price DECIMAL(10 , 2) NOT NULL,
            status VARCHAR(12) DEFAULT 'confirmed' NOT NULL
            CHECK ( status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
        `);
    console.log("Database Initialized Successfully");
  } catch (error) {
    throw new Error("Database Initialization failed", error);
  }
};
var DB_default = initDb;

// src/module/auth/authService.ts
import bcrypt from "bcryptjs";

// src/utils/appError.ts
var AppError = class extends Error {
  statusCode;
  isOperational;
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
};
var appError_default = AppError;

// src/utils/generateToken.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  const { id, name, email, role } = payload;
  const jwtPayload = {
    id,
    name,
    email,
    role
  };
  const secret = config_default.jwt_secret;
  if (!secret) {
    throw new appError_default("Jwt secret is not configured", 404);
  }
  const token = jwt.sign(jwtPayload, secret, { expiresIn: "1d" });
  return token;
};

// src/module/auth/authService.ts
var signupUser = async (payload) => {
  const { name, email, password, role } = payload;
  const emailExist = await pool.query(`
            SELECT email FROM users WHERE
            email=$1
        `, [email]);
  if (emailExist.rows.length > 0) {
    throw new appError_default("email already registered", 409);
  }
  const pass = password.toString();
  const hashedPassword = await bcrypt.hash(pass, 12);
  const result = await pool.query(`
                INSERT INTO users (name, email, password, role)
                VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
            `, [name, email, hashedPassword, role]);
  delete result.rows[0].password;
  return result;
};
var logInUser = async (payload) => {
  const { email, password } = payload;
  const pass = password.toString();
  const validUser = await pool.query(`
            SELECT * FROM users
            WHERE email=$1
        `, [email]);
  if (validUser.rowCount === 0) {
    throw new appError_default("invalid email or password,", 401);
  }
  const hashedPass = validUser.rows[0].password;
  const validPass = await bcrypt.compare(pass, hashedPass);
  if (!validPass) {
    throw new appError_default("invalid email or password", 401);
  }
  const user = validUser.rows[0];
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
  const token = generateToken(jwtPayload);
  return { token, user: jwtPayload };
};
var authService = {
  signupUser,
  logInUser
};

// src/utils/sendResHelper.ts
var sendResHelper = (res, { statusCode = 200, success, message, data }) => {
  return res.status(statusCode).json({
    success,
    message,
    ...data !== void 0 && { data }
  });
};

// src/module/auth/authController.ts
var signupUser2 = async (req, res, next) => {
  try {
    const result = await authService.signupUser(req.body);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var logInUser2 = async (req, res, next) => {
  try {
    const result = await authService.logInUser(req.body);
    return sendResHelper(res, {
      statusCode: 200,
      success: true,
      message: "Login Successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  signupUser: signupUser2,
  logInUser: logInUser2
};

// src/module/auth/authRoute.ts
var router = Router();
router.post("/signup", authController.signupUser);
router.post("/login", authController.logInUser);
var authRoute = router;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = async (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let isOperational = false;
  const errorMetaBody = typeof err === "object" && err !== null ? err : {};
  if (err instanceof appError_default) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  } else if (err instanceof SyntaxError && "body" in errorMetaBody) {
    statusCode = 400;
    message = "Validation failure";
    isOperational = true;
  } else if (errorMetaBody.code === "23505") {
    statusCode = 409;
    message = "A record with unique value already exists";
    isOperational = true;
  } else if (errorMetaBody.code === "22P02") {
    statusCode = 400;
    message = "Invalid Input syntax";
    isOperational = true;
  } else if (errorMetaBody.code === "23503") {
    statusCode = 400;
    message = "Referenced record does not exist";
    isOperational = true;
  } else if (errorMetaBody.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid Authentication Token";
    isOperational = true;
  } else if (errorMetaBody.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication Token has Expired";
    isOperational = true;
  } else if (err instanceof Error) {
    message = err.message || message;
    isOperational = false;
  }
  if (err instanceof Error) console.error(err.stack);
  console.error("[GlobalErrorHandler]", err);
  return res.status(statusCode).json({
    success: false,
    message: !isOperational ? "Internal Server Error" : message
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/module/event/eventRoute.ts
import { Router as Router2 } from "express";

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";

// src/utils/extractToken.ts
var extractToken = (authTokenHead) => {
  if (!authTokenHead) return null;
  const part = authTokenHead.trim().split(/\s+/);
  if (part.length === 1) {
    return part[0];
  }
  if (part.length === 2 && part[0].toLowerCase() === "bearer") {
    return part[1];
  }
  return null;
};
var extractToken_default = extractToken;

// src/middleware/auth.ts
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const tokenHead = req.headers.authorization;
      const token = extractToken_default(tokenHead);
      if (!token) {
        throw new appError_default("missing/invalid token", 401);
      }
      const secret = config_default.jwt_secret;
      if (!secret) {
        throw new appError_default(
          "Something went wrong, jwt secret not configured",
          500,
          false
        );
      }
      const decode = jwt2.verify(token, secret);
      if (!decode) {
        throw new appError_default("Invalid or expired token", 401);
      }
      const validUser = await pool.query(
        `
                SELECT * FROM users 
                WHERE email=$1
            `,
        [decode.email]
      );
      if (validUser.rowCount === 0) {
        throw new appError_default("User not found", 404);
      }
      if (roles.length && !roles.includes(validUser.rows[0].role)) {
        throw new appError_default(
          "Access denied. You don't have permission to perform this action",
          403
        );
      }
      req.user = decode;
      console.log(req.user);
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_default = auth;

// src/type/index.ts
var ROLES = {
  ATTENDEE: "attendee",
  ORGANIZER: "organizer"
};

// src/module/event/eventService.ts
var createEvent = async (payload, id) => {
  const organizer_id = id;
  const { title, description, category, date, location, total_seats, price } = payload;
  const available_seats = total_seats;
  const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
        `, [title, description, category, date, location, total_seats, available_seats, price, organizer_id]);
  return result;
};
var getAllEvents = async () => {
  const result = await pool.query(`
        SELECT * FROM events
        `);
  return result;
};
var getEventById = async (eventId) => {
  const result = await pool.query(`
        SELECT 
        e.id,
        e.title,
        e.description,
        e.category,
        e.date,
        e.location,
        e.total_seats,
        e.available_seats,
        e.price,
        e.organizer_id,
        json_build_object(
            'id', o.id,
            'name', o.name,
            'email',  o.email
        ) as organizer,
        e.created_at,
        e.updated_at
         FROM events e
         LEFT JOIN users o ON e.organizer_id = o.id
         WHERE e.id = $1

        `, [eventId]);
  if (result.rowCount === 0) {
    throw new appError_default("event not found", 404);
  }
  return result;
};
var UpdateEvent = async (payload, eventId, organizerId) => {
  const existingEvent = await pool.query(`
            SELECT organizer_id FROM events 
            WHERE id = $1
        `, [eventId]);
  if (existingEvent.rowCount === 0) {
    throw new appError_default("event not found", 404);
  }
  if (Number(existingEvent.rows[0].organizer_id) !== organizerId) {
    throw new appError_default("Forbidden, you are not the owner of this event!", 403);
  }
  let newAvailable_seats = null;
  if (payload.total_seats !== void 0) {
    const totalBookingSeats = await pool.query(`
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS confirmed_seats
                FROM bookings
                WHERE event_id = $1 AND status = 'confirmed';
            `, [eventId]);
    const seatsBooked = totalBookingSeats.rows[0].confirmed_seats;
    if (payload.total_seats < seatsBooked) {
      throw new appError_default(`Cannot reduce total seats to${payload.total_seats} because ${seatsBooked} seats are already booked.`, 400);
    }
    newAvailable_seats = payload.total_seats - seatsBooked;
  }
  const result = await pool.query(`
        UPDATE events 
        SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        available_seats = COALESCE($7, available_seats),
        price = COALESCE($8, price),
        updated_at = NOW()

        WHERE id = $9
        RETURNING *;
        `, [
    payload.title ?? null,
    payload.description ?? null,
    payload.category ?? null,
    payload.date ?? null,
    payload.location ?? null,
    payload.total_seats ?? null,
    newAvailable_seats,
    payload.price ?? null,
    eventId
  ]);
  return result;
};
var deleteEvent = async (id, organizerId) => {
  const existEvent = await pool.query(`
        SELECT e.organizer_id, 
        EXISTS (
            SELECT 1 
            FROM bookings b
            WHERE b.event_id = e.id
                AND b.status = 'confirmed'
        ) AS has_confirmed_bookings
        FROM events e
        WHERE e.id = $1
        `, [id]);
  if (existEvent.rowCount === 0) {
    throw new appError_default("event not found", 404);
  }
  if (Number(existEvent.rows[0].organizer_id) !== organizerId) {
    throw new appError_default("not the owner", 403);
  }
  if (existEvent.rows[0].has_confirmed_booking) {
    throw new appError_default("event has confirmed bookings", 400);
  }
  const result = await pool.query(`
            DELETE FROM events WHERE 
            id=$1
        `, [id]);
  return result;
};
var eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  UpdateEvent,
  deleteEvent
};

// src/module/event/eventController.ts
var createEvent2 = async (req, res, next) => {
  try {
    const id = req.user?.id;
    const result = await eventService.createEvent(req.body, id);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var getAllEvents2 = async (req, res, next) => {
  try {
    const id = req.user?.id;
    const result = await eventService.getAllEvents();
    return sendResHelper(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};
var getEventsById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await eventService.getEventById(id);
    return sendResHelper(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var updateEvent = async (req, res, next) => {
  try {
    const organizerId = Number(req.user?.id);
    const eventId = Number(req.params.id);
    const body = req.body;
    if (!body || typeof body !== "object" || Object.keys(body).length === 0) {
      throw new appError_default("Request body cannot be empty", 400);
    }
    const result = await eventService.UpdateEvent(body, eventId, organizerId);
    return sendResHelper(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent2 = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const organizer_id = Number(req.user?.id);
    const result = await eventService.deleteEvent(id, organizer_id);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getEventsById,
  updateEvent,
  deleteEvent: deleteEvent2
};

// src/module/event/eventRoute.ts
var router2 = Router2();
router2.post("/", auth_default(ROLES.ORGANIZER), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getEventsById);
router2.patch("/:id", auth_default(ROLES.ORGANIZER), eventController.updateEvent);
router2.delete("/:id", auth_default(ROLES.ORGANIZER), eventController.deleteEvent);
var eventRoute = router2;

// src/module/bookings/bookingRoute.ts
import { Router as Router3 } from "express";

// src/module/bookings/bookingService.ts
var createBooking = async (payload, userId) => {
  const { event_id, tickets_booked } = payload;
  if (tickets_booked <= 0) {
    throw new appError_default("tickets_booked can not be '0' or negative number", 400);
  }
  const existEvent = await pool.query(
    `
            SELECT * FROM events WHERE
            id = $1
        `,
    [event_id]
  );
  if (existEvent.rowCount === 0) {
    throw new appError_default("event not found", 404);
  }
  if (Number(existEvent.rows[0].organizer_id) === Number(userId)) {
    throw new appError_default("organizers cannot book their own events", 403);
  }
  if (new Date(existEvent.rows[0].date).getTime() < Date.now()) {
    throw new appError_default("event already passed", 400);
  }
  if (Number(existEvent.rows[0].available_seats) < Number(tickets_booked)) {
    throw new appError_default("Insufficient seats", 400);
  }
  const totalPrice = Number(existEvent.rows[0].price) * Number(tickets_booked);
  const result = await pool.query(
    `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price) VALUES ($1, $2, $3, $4) 
        RETURNING *
    `,
    [event_id, userId, tickets_booked, totalPrice]
  );
  if (result.rowCount) {
    const UpdatedAvailableSeats = Number(existEvent.rows[0].available_seats) - Number(tickets_booked);
    await pool.query(
      `
               UPDATE events 
               SET 
               available_seats = COALESCE($1, available_seats),
               updated_at = NOW()
                
               WHERE id = $2
            `,
      [UpdatedAvailableSeats ?? null, event_id]
    );
  }
  return result;
};
var getBookings = async (userId) => {
  const result = await pool.query(
    `
          SELECT 
          b.id,
          json_build_object(
            'id', e.id,
            'title', e.title,
            'date', e.date,
            'location', e.location
          ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
          FROM bookings b
          INNER JOIN events e ON b.event_id = e.id
          WHERE b.attendee_id = $1
          ORDER BY b.created_at DESC;
          `,
    [userId]
  );
  if (result.rowCount === 0) {
    throw new appError_default("no bookings found", 404);
  }
  return result;
};
var cancelBookings = async (userId, bookingId) => {
  const existBooking = await pool.query(
    `
           SELECT 
      b.id,
      b.attendee_id,
      b.event_id,
      b.tickets_booked,
      b.status,
      e.date AS event_date
    FROM bookings b
    INNER JOIN events e ON b.event_id = e.id
    WHERE b.id = $1;
      `,
    [bookingId]
  );
  if (existBooking.rowCount === 0) {
    throw new appError_default("Booking not found", 404);
  }
  const booking = existBooking.rows[0];
  if (Number(booking.attendee_id) !== Number(userId)) {
    throw new appError_default(
      "Forbidden, you cannot cancel someone else's booking",
      403
    );
  }
  if (booking.status === "cancelled") {
    throw new appError_default("Booking is already cancelled", 409);
  }
  if (new Date(booking.event_date).getTime() < Date.now()) {
    throw new appError_default(
      "A booking cannot be cancelled after the event has started",
      400
    );
  }
  const result = await pool.query(
    `
  UPDATE bookings
  SET status = 'cancelled'
  WHERE id = $1
  RETURNING *;
  `,
    [bookingId]
  );
  await pool.query(
    `
  UPDATE events
  SET 
    available_seats = available_seats + $1,
    updated_at = NOW()
  WHERE id = $2;
  `,
    [booking.tickets_booked, booking.event_id]
  );
  return result;
};
var bookingService = {
  createBooking,
  getBookings,
  cancelBookings
};

// src/module/bookings/bookingController.ts
var createBooking2 = async (req, res, next) => {
  try {
    const userId = Number(req.user?.id);
    const result = await bookingService.createBooking(req.body, userId);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var getBookings2 = async (req, res, next) => {
  try {
    const userId = Number(req.user?.id);
    const result = await bookingService.getBookings(userId);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "Bookings retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};
var cancelBookings2 = async (req, res, next) => {
  try {
    const userId = Number(req.user?.id);
    const bookingId = Number(req.params.id);
    const result = await bookingService.cancelBookings(userId, bookingId);
    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBooking: createBooking2,
  getBookings: getBookings2,
  cancelBookings: cancelBookings2
};

// src/module/bookings/bookingRoute.ts
var router3 = Router3();
router3.post("/", auth_default(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.createBooking);
router3.get("/", auth_default(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.getBookings);
router3.patch("/:id/cancel", auth_default(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.cancelBookings);
var bookingRoute = router3;

// src/app.ts
import cors from "cors";
var app = express();
var corsOptions = {
  origin: ["http://localhost:3000", "http://localhost:5000"],
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (req, res) => {
  res.send("Event Hive Server is on Fire");
});
app.all("/{*splat}", (req, res, next) => {
  next(new appError_default(`Cannot find ${req.originalUrl} on this server!`, 404));
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var port = config_default.port;
var main = async () => {
  try {
    await DB_default();
    app_default.listen(port, () => {
      console.log(`Example app listening on port ${port}`);
    });
  } catch (error) {
    throw new Error("Internal sever error", error);
  }
};
main();
//# sourceMappingURL=server.js.map