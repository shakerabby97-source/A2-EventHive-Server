import express, { Application, Request, Response } from "express";


const app: Application = express();

// global middleware - body parser
app.use(express.json());



app.get('/', (req: Request, res: Response) => {
  res.send('Event Hive Server is on Fire')
})



export default app;