import { Router } from "express";
import auth from "../../middleware/auth";
import { ROLES } from "../../type";
import { bookingController } from "./bookingController";

const router = Router()

router.post("/", auth(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.createBooking)


// get bookings
router.get("/", auth(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.getBookings)

// cancel bookings
router.patch("/:id/cancel", auth(ROLES.ATTENDEE, ROLES.ORGANIZER), bookingController.cancelBookings)


export const bookingRoute = router;