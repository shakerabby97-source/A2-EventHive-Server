import express, { Application, NextFunction, Request, Response } from "express";
import { authRoute } from "./module/auth/authRoute";
import globalErrorHandler from "./middleware/globalErrorHandler";
import { eventRoute } from "./module/event/eventRoute";
import { bookingRoute } from "./module/bookings/bookingRoute";
import cors from "cors";
import AppError from "./utils/appError";


const app: Application = express();

// cors
const corsOptions = {
  origin: ['http://localhost:3000', 'http://localhost:5000'],
  optionsSuccessStatus: 200 
}

app.use(cors(corsOptions))

// global middleware - body parser
app.use(express.json());


// auth routes
app.use("/api/v1/auth", authRoute)

// event routes
app.use("/api/v1/events", eventRoute)

// booking routes
app.use("/api/v1/bookings", bookingRoute)


// root
app.get('/', (req: Request, res: Response) => {
  res.send('Event Hive Server is on Fire')
})

app.all("/{*splat}", (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server!`, 404));
});

app.use(globalErrorHandler)



export default app;