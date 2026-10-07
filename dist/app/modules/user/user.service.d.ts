import { IUser } from "./user.interface";
import { JwtPayload } from "jsonwebtoken";
export declare const UserServices: {
    createUser: (payload: Partial<IUser>) => Promise<{
        auths: {
            id: string;
            provider: string;
            providerId: string;
            userId: string;
        }[];
    } & {
        id: string;
        name: string;
        email: string;
        password: string | null;
        role: import("@prisma/client").$Enums.Role;
        phone: string | null;
        picture: string | null;
        address: string | null;
        isDeleted: boolean;
        isActive: import("@prisma/client").$Enums.IsActive;
        isVerified: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getMyProfile: (userId: string) => Promise<{
        user: {
            id: string;
            name: string;
            email: string;
            role: import("@prisma/client").$Enums.Role;
            phone: string | null;
            picture: string | null;
            address: string | null;
            isDeleted: boolean;
            isActive: import("@prisma/client").$Enums.IsActive;
            isVerified: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    updateUser: (userId: string, payload: Partial<IUser>, decodedToken: JwtPayload) => Promise<{
        id: string;
        name: string;
        email: string;
        role: import("@prisma/client").$Enums.Role;
        phone: string | null;
        picture: string | null;
        address: string | null;
        isDeleted: boolean;
        isActive: import("@prisma/client").$Enums.IsActive;
        isVerified: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
};
//# sourceMappingURL=user.service.d.ts.map