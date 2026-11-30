import { NextFunction, Request, Response } from "express";
import { sendResHelper } from "../utils/sendResHelper";
import { eventService } from "./eventService";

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

export const eventController = {
  createEvent,
};
