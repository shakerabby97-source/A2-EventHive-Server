import { pool } from "../DB"
import { EventReqBody } from "../type"
import AppError from "../utils/appError";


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

    // checking that whether the user created the event he trying to update or not!
    const validOrganizerEvent = await pool.query(`
            SELECT * FROM events 
            WHERE organizer_id = $1
        `, [organizerId])

    if(validOrganizerEvent.rowCount === 0){
        throw new AppError("Forbidden, you can not update this event!", 403)
    }

    if(validOrganizerEvent.rows[0].id !== eventId){
        throw new AppError("Forbidden, you can not update this event!", 403)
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
        price = COALESCE($7, price),
        updated_at = NOW()

        WHERE id = $8
        RETURNING *;
        `, [
            payload.title ?? null,
            payload.description ?? null,
            payload.category ?? null,
            payload.date ?? null,
            payload.location ?? null,
            payload.total_seats ?? null,
            payload.price ?? null,
            eventId,
        ])

    return result;
}

export const eventService = {
    createEvent,
    getAllEvents,
    getEventById,
    UpdateEvent,
}