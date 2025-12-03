import { UserRole } from "@prisma/client";

export type IRegisterOwner = {
  firstName?: string;
  lastName?: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  password: string;
};

export type IRegisterCleaner = {
  firstName?: string;
  lastName?: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  password: string;
};

export type IUpdateOwner = {
  firstName?: string;
  lastName?: string;
  profileImage?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  loacation?: string;
  companyName?: string;
};
