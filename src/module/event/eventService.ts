import { pool } from "../../DB"
import { EventReqBody } from "../../type"
import AppError from "../../utils/appError";


const createEvent = async (payload: EventReqBody, id: number) => {

    const organizer_id = id;

    const {title, description, category, date, location, total_seats, price} = payload;

    const available_seats = total_seats;


    const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
        `, [title, description, category, date, location, total_seats, available_seats, price, organizer_id]);

    return result;
}

const getAllEvents = async()=>{
    const result = await pool.query(`
        SELECT * FROM events
        `)

    return result;
}

const getEventById = async(eventId: number)=> {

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

        `, [eventId])

        if(result.rowCount === 0){
            throw new AppError("event not found", 404)
        }

    return result;
}

const UpdateEvent = async (
    payload: Partial<EventReqBody>, 
    eventId: number,
    organizerId: number,
 )=> {

    // 
    const existingEvent = await pool.query(`
            SELECT organizer_id FROM events 
            WHERE id = $1
        `, [eventId])

        // checking event exist or not
    if(existingEvent.rowCount === 0){
        throw new AppError("event not found", 404)
    }

    // checking valid organizer or not
    if(Number(existingEvent.rows[0].organizer_id) !== organizerId){
        throw new AppError("Forbidden, you are not the owner of this event!", 403)
    }

    // checking total_seats and updating available_seats according
    let newAvailable_seats: number | null = null;

    if(payload.total_seats !== undefined){

        // getting the sum of booked seats
        const totalBookingSeats = await pool.query(`
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS confirmed_seats
                FROM bookings
                WHERE event_id = $1 AND status = 'confirmed';
            `, [eventId])

        const seatsBooked = totalBookingSeats.rows[0].confirmed_seats;

        if(payload.total_seats < seatsBooked){
            throw new AppError(`Cannot reduce total seats to${payload.total_seats} because ${seatsBooked} seats are already booked.`, 400)
        }

        // assigning the available seats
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
            eventId,
        ])

    return result;
}

const deleteEvent = async(id: number, organizerId: number)=>{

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

    if(existEvent.rowCount === 0){
        throw new AppError("event not found", 404)
    }

    if(Number(existEvent.rows[0].organizer_id) !== organizerId){
        throw new AppError("not the owner", 403)
    }

    // checking is the event has any booking with status confirmed

    if( existEvent.rows[0].has_confirmed_booking ){
        throw new AppError("event has confirmed bookings", 400)
    }

    const result = await pool.query(`
            DELETE FROM events WHERE 
            id=$1
        `,[id]);

    return result;
}

export const eventService = {
    createEvent,
    getAllEvents,
    getEventById,
    UpdateEvent,
    deleteEvent,
}