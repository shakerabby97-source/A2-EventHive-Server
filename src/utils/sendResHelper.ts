import { Response } from "express";

interface ApiRes<T> {
    statusCode: number,
    success: boolean,
    message: string,
    data?: T,
}


export const sendResHelper = <T>(res: Response, {statusCode = 200, success, message, data}: ApiRes<T>) => {

    return res.status(statusCode).json({
        success,
        message,
        ...(data !== undefined && {data})
    })
}