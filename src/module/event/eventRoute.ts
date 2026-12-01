import { Router } from "express";
import auth from "../../middleware/auth";
import { ROLES } from "../../type";
import { eventController } from "./eventController";

const router = Router();
// creating event route
router.post("/", auth(ROLES.ORGANIZER), eventController.createEvent)

// get all events
router.get("/" , eventController.getAllEvents)

// get event by id
router.get("/:id", eventController.getEventsById)

// update event 
router.patch("/:id", auth(ROLES.ORGANIZER), eventController.updateEvent)

// delete event
router.delete("/:id", auth(ROLES.ORGANIZER), eventController.deleteEvent)


export const eventRoute = router;