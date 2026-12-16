import { NextFunction, Request, Response } from "express";

interface HttpError extends Error {
    statusCode?: number;
}

const errorHandler = (error: HttpError, _req: Request, res: Response, _next: NextFunction) => {
    const statusCode = error.statusCode || 500;

    return res.status(statusCode).json({
        success: false,
        message: error.message || "Something went wrong",
    });
};

export default errorHandler;
