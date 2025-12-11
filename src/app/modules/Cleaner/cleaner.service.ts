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
    andConditions.push({ role });
  }

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  // Fetch users WITHOUT ratingsReceived
  const users = await prisma.user.findMany({
    where: whereConditions,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      phoneNumber: true,
      profileImage: true,
      isOnline: true,
      profileCompleted: true,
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
      // Removed ratingsReceived
    },
    skip,
    take: limit,
    orderBy:
      sortBy && sortOrder ? { [sortBy]: sortOrder } : { createdAt: "desc" },
  });

  // Fetch ratings separately for calculations
  const userIds = users.map((u) => u.id);
  const ratings = await prisma.rating.findMany({
    where: { cleanerId: { in: userIds } },
    select: {
      cleanerId: true,
      rating: true,
    },
  });

  const ratingsMap: Record<string, number[]> = {};
  ratings.forEach((r) => {
    if (!ratingsMap[r.cleanerId]) ratingsMap[r.cleanerId] = [];
    ratingsMap[r.cleanerId].push(r.rating);
  });

  // Map users with calculated avgRating and totalReviews
  const usersWithRatings = users.map((user) => {
    const userRatings = ratingsMap[user.id] || [];
    const totalReviews = userRatings.length;
    const avgRating =
      totalReviews > 0
        ? parseFloat(
            (userRatings.reduce((a, b) => a + b, 0) / totalReviews).toFixed(1)
          )
        : 0;

    return {
      ...user,
      totalReviews,
      avgRating,
    };
  });

  const total = await prisma.user.count({ where: whereConditions });

  return {
    meta: { page, limit, total },
    data: usersWithRatings,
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
