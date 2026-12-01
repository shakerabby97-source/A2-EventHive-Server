import { NextFunction, Request, Response } from "express";
import { authService } from "./authService";
import { sendResHelper } from "../../utils/sendResHelper";

const signupUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.signupUser(req.body);

    return sendResHelper(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};
const logInUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.logInUser(req.body);

    return sendResHelper(res, {
      statusCode: 200,
      success: true,
      message: "Login Successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signupUser,
  logInUser,
};
