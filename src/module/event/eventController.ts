import { NextFunction, Request, Response } from "express";
import { sendResHelper } from "../../utils/sendResHelper";
import { eventService } from "./eventService";
import AppError from "../../utils/appError";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const id = req.user?.id

    const result = await eventService.createEvent(req.body, id)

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


const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const id = req.user?.id

    const result = await eventService.getAllEvents()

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


const getEventsById = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const id = Number(req.params.id)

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


const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const organizerId = Number(req.user?.id);

    const eventId = Number(req.params.id);
    const body  = req.body

    if(!body || typeof body !== "object" || Object.keys(body).length === 0){
        throw new AppError("Request body cannot be empty", 400)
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

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const id = Number(req.params.id)
    const organizer_id = Number(req.user?.id)


    const result = await eventService.deleteEvent(id, organizer_id)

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

export const eventController = {
  createEvent,
  getAllEvents,
  getEventsById,
  updateEvent,
  deleteEvent,
};
