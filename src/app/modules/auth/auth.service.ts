import AppError from "../../errorHelpers/AppError";
import { IUser } from "../user/user.interface";
import httpStatus from "http-status-codes"
import bcryptjs from "bcryptjs";
import { generateToken } from "../../utils/jwt";
import { envVars } from "../../config/env";
import { prisma } from "../../config/prisma";



const credentialsLogin = async(payload: Partial<IUser>) => {
    const {email, password} = payload;

    const isUserExist = await prisma.user.findUnique({ where: { email: email as string } })
    // console.log(isUserExist)

    if(!isUserExist){
        throw new AppError(httpStatus.BAD_REQUEST, "Email address invalid")
    }
    const isPasswordMatched = await bcryptjs.compare(password as string, isUserExist.password as string)

    if(!isPasswordMatched){
        throw new AppError(httpStatus.BAD_REQUEST, "Incorrect Password")
    }

    const jwtPayload = {
        userId: isUserExist.id,
        email: isUserExist.email,
        phone: isUserExist.phone,
        role: isUserExist.role
    }

    const accessToken = generateToken(jwtPayload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES)

    return {
        accessToken
    }

}


export const AuthServices = {
    credentialsLogin
}
