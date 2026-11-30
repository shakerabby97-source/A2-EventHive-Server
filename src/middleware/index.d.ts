import { JwtPayload } from "jsonwebtoken"
import { Roles } from "../type";


declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}

export {};