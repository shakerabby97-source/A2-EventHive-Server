import { pool } from "../../DB"
import { BookingReqBody } from "../../type"

const createBooking = async(payload: BookingReqBody, userId: number)=> {

    const {event_id, tickets_booked} = payload;

    // checking if event exist or not
    
    const result = await pool.query(`
        
    `)
}

export const bookingService = {
    createBooking,
}