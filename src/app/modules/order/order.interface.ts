import { PaymentMethod, DeliveryStatus, PaymentStatus } from "@prisma/client";

// Input for creating a new address directly at checkout
export interface INewAddressInput {
  title?: string;
  recipientName?: string;
  phone: string;
  address: string;
  city?: string;
  saveToAddressBook?: boolean;
}

// Payload submitted by customer at checkout
export interface ICheckoutPayload {
  paymentMethod: PaymentMethod; // ONLINE | COD | HYBRID
  addressId?: string;           // Selected from saved UserAddress book
  newAddress?: INewAddressInput; // Or a newly entered address
  phone?: string;               // Direct fallback phone
  shippingAddress?: string;      // Direct fallback address
}

// Query parameters for admin orders listing
export interface IOrderFilterQuery {
  type?: "hardcopy" | "softcopy";
  deliveryStatus?: DeliveryStatus;
  paymentStatus?: PaymentStatus;
  page?: string;
  limit?: string;
}

