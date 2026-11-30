import { Router } from "express";
import auth from "../middleware/auth";
import { ROLES } from "../type";
import { eventController } from "./eventController";

const router = Router();
// creating event route
router.post("/", auth(ROLES.ORGANIZER), eventController.createEvent)


export const eventRoute = router;