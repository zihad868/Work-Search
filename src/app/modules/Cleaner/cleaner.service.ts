import { OfferStatus, Prisma, UserRole } from "@prisma/client";
import { IPaginationOptions } from "../../../interfaces/paginations";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";

const getCleaner = async (
  filters: {
    searchTerm?: string;
    role?: UserRole;
  },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm, role } = filters;

  const andConditions: Prisma.UserWhereInput[] = [{ role: UserRole.CLENER }];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { firstName: { contains: searchTerm, mode: "insensitive" } },
        { lastName: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (role) {
    andConditions.push({
      role: role,
    });
  }

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const users = await prisma.user.findMany({
    where: {
      ...whereConditions,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      phoneNumber: true,
      dateOfBirth: true,
      createdAt: true,
      updatedAt: true,
      isVerified: true,
      status: true,
      profileCompleted: true,
      isOnline: true,
      profileImage: true,
      cleaners: {
        select: {
          loacation: true,
          serviceCategory: true,
          businessName: true,
          businessDescription: true,
          businessLocation: true,
          rate: true,
        },
      },
    },
    skip,
    take: limit,
    orderBy:
      sortBy && sortOrder
        ? { [sortBy]: sortOrder }
        : {
            createdAt: "desc",
          },
  });

  const total = await prisma.user.count({
    where: {
      ...whereConditions,
    },
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: users,
  };
};

const CleanerStats = async (userId: string) => {
  const totalOrder = await prisma.offer.count({
    where: {
      senderId: userId,
    },
  });
  const activeOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      status: OfferStatus.ACTIVE,
    },
  });

  const completedOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      status: OfferStatus.COMPLETED,
    },
  });

  const cancelledOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      status: OfferStatus.CANCELLED,
    },
  });

  return {
    totalOrder,
    activeOrder,
    completedOrder,
    cancelledOrder,
  };
};

export const CleanerService = {
  getCleaner,
  CleanerStats,
};
