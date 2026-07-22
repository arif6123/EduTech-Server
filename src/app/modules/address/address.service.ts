import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { IUserAddressPayload } from "./address.interface";

// Save a new address in user's address book
const createAddress = async (userId: string, payload: IUserAddressPayload) => {
  // If user sets this as default, unset previous default addresses
  if (payload.isDefault) {
    await prisma.userAddress.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  // If this is the user's first address, mark it default automatically
  const count = await prisma.userAddress.count({ where: { userId } });
  const isDefault = payload.isDefault || count === 0;

  return prisma.userAddress.create({
    data: {
      userId,
      ...payload,
      isDefault,
    },
  });
};

// Retrieve all saved addresses of the authenticated user
const getMyAddresses = async (userId: string) => {
  return prisma.userAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
};

// Update an existing address
const updateAddress = async (
  userId: string,
  addressId: string,
  payload: Partial<IUserAddressPayload>
) => {
  const existing = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Address not found");
  }

  // Handle default address toggle
  if (payload.isDefault) {
    await prisma.userAddress.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  return prisma.userAddress.update({
    where: { id: addressId },
    data: payload,
  });
};

// Explicitly set an address as default
const setDefaultAddress = async (userId: string, addressId: string) => {
  const existing = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Address not found");
  }

  await prisma.userAddress.updateMany({
    where: { userId },
    data: { isDefault: false },
  });

  return prisma.userAddress.update({
    where: { id: addressId },
    data: { isDefault: true },
  });
};

// Delete an address from address book
const deleteAddress = async (userId: string, addressId: string) => {
  const existing = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Address not found");
  }

  await prisma.userAddress.delete({ where: { id: addressId } });
  return true;
};

export const AddressService = {
  createAddress,
  getMyAddresses,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};

