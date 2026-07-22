// Interface for creating or updating a user address
export interface IUserAddressPayload {
  title?: string;          // e.g. "Home", "Office", "Mess"
  recipientName?: string;  // Name of the person receiving the parcel
  phone: string;           // Contact phone number
  address: string;         // Detailed street address
  city?: string;           // City/District e.g. "Dhaka"
  isDefault?: boolean;     // Set as default delivery address
}

