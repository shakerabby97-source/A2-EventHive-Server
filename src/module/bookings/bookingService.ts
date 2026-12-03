import { pool } from "../../DB";
import { BookingReqBody } from "../../type";
import AppError from "../../utils/appError";

const createBooking = async (payload: BookingReqBody, userId: number) => {
  const { event_id, tickets_booked } = payload;

  if(tickets_booked <= 0){
    throw new AppError("tickets_booked can not be '0' or negative number",400)
  }

  // checking if event exist or not
  const existEvent = await pool.query(
    `
            SELECT * FROM events WHERE
            id = $1
        `,
    [event_id],
  );

  if (existEvent.rowCount === 0) {
    throw new AppError("event not found", 404);
  }

  // checking if req user id is same as event organizer_id
  if (Number(existEvent.rows[0].organizer_id) === Number(userId)) {
    throw new AppError("organizers cannot book their own events", 403);
  }

  // checking if event date already passed
  if (new Date(existEvent.rows[0].date).getTime() < Date.now()) {
    throw new AppError("event already passed", 400);
  }

  // checking if seats are sufficient
  if (Number(existEvent.rows[0].available_seats) < Number(tickets_booked)) {
    throw new AppError("Insufficient seats", 400);
  }

  // calculating total price
  const totalPrice = Number(existEvent.rows[0].price) * Number(tickets_booked);

  const result = await pool.query(
    `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price) VALUES ($1, $2, $3, $4) 
        RETURNING *
    `,
    [event_id, userId, tickets_booked, totalPrice],
  );

  if (result.rowCount) {
    const UpdatedAvailableSeats =
      Number(existEvent.rows[0].available_seats) - Number(tickets_booked);

    await pool.query(`
               UPDATE events 
               SET 
               available_seats = COALESCE($1, available_seats),
               updated_at = NOW()
                
               WHERE id = $2
            `,[UpdatedAvailableSeats ?? null, event_id]);
  }

  return result;
};


const getBookings = async(userId: number)=> {

    const existBookings = await pool.query(
      ` 
      SELECT user_id FROM bookings b
      WHERE b.user_id = $1
      `,
    [userId])

    if(existBookings.rowCount === 0){
      throw new AppError("no bookings found", 404)
    }

    const result = await pool.query(`
          SELECT * FROM bookings 
          where id = $1
      `, [userId]);

    return result;
}

export const bookingService = {
  createBooking,
  getBookings,
};
