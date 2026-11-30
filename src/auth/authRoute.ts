import { Router } from "express";
import { authController } from "./authController";


const router = Router();

router.post("/signup", authController.signupUser)

router.post("/login", authController.logInUser)

export const authRoute = router;