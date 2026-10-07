import { Request, Response, NextFunction } from "express";
import { JwtPayload } from "jsonwebtoken";
import { verifyToken } from "../utils/jwt";
import { envVars } from "../config/env";

export const optionalAuth = () => async (req: Request, res: Response, next: NextFunction) => {
  try {
    const accessToken = req.headers.authorization || req.cookies?.accessToken;
    if (accessToken) {
      const verifiedToken = verifyToken(accessToken, envVars.JWT_ACCESS_SECRET) as JwtPayload;
      req.user = verifiedToken;
    }
    next();
  } catch {
    // If token is invalid or expired, continue gracefully as a guest
    next();
  }
};
