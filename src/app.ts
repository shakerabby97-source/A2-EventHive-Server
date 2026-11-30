import express, { Application, Request, Response } from "express";
import { authRoute } from "./auth/authRoute";
import globalErrorHandler from "./middleware/globalErrorHandler";
import { eventRoute } from "./event/eventRoute";


const app: Application = express();

// global middleware - body parser
app.use(express.json());


// auth routes
app.use("/api/v1/auth", authRoute)

// event routes
app.use("/api/v1/events", eventRoute)


// root
app.get('/', (req: Request, res: Response) => {
  res.send('Event Hive Server is on Fire')
})


app.use(globalErrorHandler)



export default app;