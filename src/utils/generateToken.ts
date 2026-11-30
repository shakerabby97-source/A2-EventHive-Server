import  jwt  from "jsonwebtoken";
import { UserTokenData } from "../type";
import config from "../config";
import AppError from "./appError";

export const generateToken =(payload: UserTokenData)=> {
    const {id, name, email, role} = payload;

    const jwtPayload = {
        id,
        name,
        email,
        role
    }

    const secret = config.jwt_secret;
    if(!secret){
        throw new AppError("Jwt secret is not configured", 404)
    }

    const token = jwt.sign(jwtPayload, secret, {expiresIn: "1h"})

    return token;
}

