import { Router } from "express";
import auth from "../../middleware/auth";
import { ROLES } from "../../type";
import { bookingController } from "./bookingController";

const router = Router()

router.post("/", auth(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.createBooking)


// get bookings
router.post("/", auth(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.createBooking)


export const bookingRoute = router;