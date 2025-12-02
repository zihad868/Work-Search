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

export type IUpdateOwner = {};
