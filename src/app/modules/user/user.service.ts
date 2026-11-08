import AppError from "../../errorHelpers/AppError";
import { IUser, Role } from "./user.interface";
import httpStatus from "http-status-codes"
import bcryptjs from "bcryptjs"
import { envVars } from "../../config/env";
import { JwtPayload } from "jsonwebtoken";
import { prisma } from "../../config/prisma";
import { CreditTransactionType, Prisma } from "@prisma/client";




const createUser = async(payload : Partial<IUser>) => {
    const {email, password, auths, ...rest} = payload;

    const isUserExist = await prisma.user.findUnique({ where: { email: email as string } })

    if(payload.role === Role.ADMIN){
        throw new AppError(httpStatus.BAD_REQUEST, "Your cannot create ADMIN") 
    }

    if(isUserExist) {
        throw new AppError(httpStatus.BAD_REQUEST, "User Already Exist")
    }

    const hashedPassword = await bcryptjs.hash(password as string, Number(envVars.BCRYPT_SALT_ROUND))

    const data: Prisma.UserCreateInput = {
      email: email as string,
      password: hashedPassword,
      name: rest.name as string,
    };

    if (rest.phone) data.phone = rest.phone;
    if (rest.picture) data.picture = rest.picture;
    if (rest.address) data.address = rest.address;
    if (rest.role) data.role = rest.role;
    if (auths?.length) data.auths = { create: auths };

    const user = await prisma.user.create({
      data,
      include: { auths: true },
    });

    // নতুন ইউজারের জন্য অটোমেটিক ওয়ালেট ও ২ ক্রেডিট ওয়েলকাম বোনাস
    if (user.role === Role.USER) {
      try {
        await prisma.$transaction(async (tx) => {
          const wallet = await tx.creditWallet.create({
            data: {
              studentId: user.id,
              balance: 2,
              reservedBalance: 0,
              lastDailyClaimAt: new Date(),
            },
          });

          await tx.creditTransaction.create({
            data: {
              walletId: wallet.id,
              type: CreditTransactionType.BONUS,
              amount: 2,
              balanceAfter: 2,
              referenceId: "WELCOME_SIGNUP_BONUS",
              idempotencyKey: `idem_welcome_${user.id}`,
            },
          });
        });
      } catch (err) {
        console.error("Failed to initialize welcome wallet credits:", err);
      }
    }

    return user;
}

const getMyProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    omit: { password: true },
  });
  if(!user){
    throw new Error('User not found');
  }
  
  return {
    user
  }
};

const updateUser = async (userId: string, payload: Partial<IUser>, decodedToken: JwtPayload) => {

    const isUserExist = await prisma.user.findUnique({ where: { id: userId } });
    // user not exist
    if(!isUserExist) {
        throw new AppError(httpStatus.NOT_FOUND, "User not found")
    }
    // if body data have role
    if(payload.role){
        if(decodedToken.role === Role.USER || decodedToken.role === Role.ADMIN){
            throw new AppError(httpStatus.FORBIDDEN, "Your are not authorized")
        }
    }
    // if body data have status
    // if(payload.accountStatus || payload.commissionRate || payload.status) {
    //     if(decodedToken.role === Role.USER || decodedToken.role === Role.AGENT){
    //         throw new AppError(httpStatus.FORBIDDEN, "Your are not authorized")
    //     }
    // }

    if (payload.password) {
        payload.password = await bcryptjs.hash(payload.password, Number(envVars.BCRYPT_SALT_ROUND))
    }

    if(payload.phone){
        const phoneRegex = /^01[0-9]{9}$/;
        if(!phoneRegex.test(payload.phone)){
            throw new AppError(httpStatus.BAD_REQUEST, 'Invalid phone number format')
        }
    }

    if(payload.email){
        throw new AppError(httpStatus.BAD_REQUEST, "email can not be change")
    }

    const { auths, enrolledCourses, purchasedBooks, examsTaken, results, ...data } = payload;

    const newUpdateduser = await prisma.user.update({
        where: { id: userId },
        data,
        omit: { password: true },
    })

    return newUpdateduser
}

export const UserServices = {
    createUser,
    getMyProfile,
    updateUser
}
