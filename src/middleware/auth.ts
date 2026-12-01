import { NextFunction, Request, Response } from "express";
import AppError from "../utils/appError";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import { Roles } from "../type";
import { pool } from "../DB";
import extractToken from "../utils/extractToken";

const auth = (...roles: Roles[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokenHead = req.headers.authorization;

      const token = extractToken(tokenHead);
  
      if (!token) {
        throw new AppError("missing/invalid token", 401);
      }
      const secret = config.jwt_secret;

      if (!secret) {
        throw new AppError(
          "Something went wrong, jwt secret not configured",
          500,
          false,
        );
      }

      const decode = jwt.verify(token, secret) as JwtPayload;

      if (!decode) {
        throw new AppError("Invalid or expired token", 401);
      }

      // checking  valid user
      const validUser = await pool.query(
        `
                SELECT * FROM users 
                WHERE email=$1
            `,
        [decode.email],
      );

      if (validUser.rowCount === 0) {
        throw new AppError("User not found", 404);
      }

      // valid role checking
      if (roles.length && !roles.includes(validUser.rows[0].role)) {
        throw new AppError(
          "Access denied. You don't have permission to perform this action",
          403,
        );
      }
      // attaching the user to req object
      req.user = decode;
      console.log(req.user);

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
