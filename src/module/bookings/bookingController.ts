import { NextFunction, Request, Response } from "express";
import { sendResHelper } from "../../utils/sendResHelper";
import { bookingService } from "./bookingService";

const createBooking = async(req: Request, res: Response, next: NextFunction)=> {
    try {

        const userId = Number(req.user?.id)
    
        const result = await bookingService.createBooking(req.body, userId)
    
        return sendResHelper(res, {
          statusCode: 201,
          success: true,
          message: "Tickets booked successfully",
          data: result.rows[0]
        });
      } catch (error) {
        next(error);
      }
}


const getBookings = async(req: Request, res: Response, next: NextFunction)=> {
    try {

        const userId = Number(req.user?.id)
    
        const result = await bookingService.getBookings(userId)
    
        return sendResHelper(res, {
          statusCode: 201,
          success: true,
          message: "Bookings retrieved successfully",
          data: result.rows
        });
      } catch (error) {
        next(error);
      }
}



const cancelBookings = async(req: Request, res: Response, next: NextFunction)=> {
    try {

        const userId = Number(req.user?.id)
        const bookingId = Number(req.params.id);
    
        const result = await bookingService.cancelBookings(userId, bookingId)
    
        return sendResHelper(res, {
          statusCode: 201,
          success: true,
          message: "Booking cancelled successfully",
          data: result.rows[0]
        });
      } catch (error) {
        next(error);
      }
}


export const bookingController = {
    createBooking,
    getBookings,
    cancelBookings,
}