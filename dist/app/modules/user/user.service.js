"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserServices = void 0;
const AppError_1 = __importDefault(require("../../errorHelpers/AppError"));
const user_interface_1 = require("./user.interface");
const http_status_codes_1 = __importDefault(require("http-status-codes"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const env_1 = require("../../config/env");
const prisma_1 = require("../../config/prisma");
const createUser = async (payload) => {
    const { email, password, auths, ...rest } = payload;
    const isUserExist = await prisma_1.prisma.user.findUnique({ where: { email: email } });
    if (payload.role === user_interface_1.Role.ADMIN) {
        throw new AppError_1.default(http_status_codes_1.default.BAD_REQUEST, "Your cannot create ADMIN");
    }
    if (isUserExist) {
        throw new AppError_1.default(http_status_codes_1.default.BAD_REQUEST, "User Already Exist");
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, Number(env_1.envVars.BCRYPT_SALT_ROUND));
    const data = {
        email: email,
        password: hashedPassword,
        name: rest.name,
    };
    if (rest.phone)
        data.phone = rest.phone;
    if (rest.picture)
        data.picture = rest.picture;
    if (rest.address)
        data.address = rest.address;
    if (rest.role)
        data.role = rest.role;
    if (auths?.length)
        data.auths = { create: auths };
    const user = await prisma_1.prisma.user.create({
        data,
        include: { auths: true },
    });
    return user;
};
const getMyProfile = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
        omit: { password: true },
    });
    if (!user) {
        throw new Error('User not found');
    }
    return {
        user
    };
};
const updateUser = async (userId, payload, decodedToken) => {
    const isUserExist = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    // user not exist
    if (!isUserExist) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "User not found");
    }
    // if body data have role
    if (payload.role) {
        if (decodedToken.role === user_interface_1.Role.USER || decodedToken.role === user_interface_1.Role.ADMIN) {
            throw new AppError_1.default(http_status_codes_1.default.FORBIDDEN, "Your are not authorized");
        }
    }
    // if body data have status
    // if(payload.accountStatus || payload.commissionRate || payload.status) {
    //     if(decodedToken.role === Role.USER || decodedToken.role === Role.AGENT){
    //         throw new AppError(httpStatus.FORBIDDEN, "Your are not authorized")
    //     }
    // }
    if (payload.password) {
        payload.password = await bcryptjs_1.default.hash(payload.password, Number(env_1.envVars.BCRYPT_SALT_ROUND));
    }
    if (payload.phone) {
        const phoneRegex = /^01[0-9]{9}$/;
        if (!phoneRegex.test(payload.phone)) {
            throw new AppError_1.default(http_status_codes_1.default.BAD_REQUEST, 'Invalid phone number format');
        }
    }
    if (payload.email) {
        throw new AppError_1.default(http_status_codes_1.default.BAD_REQUEST, "email can not be change");
    }
    const { auths, enrolledCourses, purchasedBooks, examsTaken, results, ...data } = payload;
    const newUpdateduser = await prisma_1.prisma.user.update({
        where: { id: userId },
        data,
        omit: { password: true },
    });
    return newUpdateduser;
};
exports.UserServices = {
    createUser,
    getMyProfile,
    updateUser
};
//# sourceMappingURL=user.service.js.map