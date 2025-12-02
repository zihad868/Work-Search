import { UserRole } from "@prisma/client";

export type IRegisterOwner = {
  firstName?: string;
  lastName?: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  password: string;
};
