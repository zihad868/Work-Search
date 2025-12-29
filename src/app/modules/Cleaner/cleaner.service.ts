import { OfferStatus, Prisma, ServiceCategory, UserRole } from "@prisma/client";
import { IPaginationOptions } from "../../../interfaces/paginations";
import { paginationHelpers } from "../../../utils/paginationHelper";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";

const getCleaner = async (
  filters: {
    searchTerm?: string;
    serviceCategory?: ServiceCategory;
  },
  options: IPaginationOptions,
  userId: string
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const { searchTerm, serviceCategory } = filters;

  console.log(serviceCategory);

  const andConditions: Prisma.UserWhereInput[] = [{ role: UserRole.CLEANER }];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { firstName: { contains: searchTerm, mode: "insensitive" } },
        { lastName: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  andConditions.push({
    cleaners: {
      some: {
        serviceCategory: serviceCategory,
      },
    },
  });

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  // Fetch all cleaners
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
    },
  });

  // Collect all ratings for these users
  const userIds = users.map((u) => u.id);
  const ratings = await prisma.rating.findMany({
    where: { cleanerId: { in: userIds } },
    select: {
      cleanerId: true,
      rating: true,
    },
  });

  // Group ratings by cleaner
  const ratingsMap: Record<string, number[]> = {};
  ratings.forEach((r) => {
    if (!ratingsMap[r.cleanerId]) ratingsMap[r.cleanerId] = [];
    ratingsMap[r.cleanerId].push(r.rating);
  });

  // Global average rating (C)
  const allRatings = ratings.map((r) => r.rating);
  const globalAvg =
    allRatings.length > 0
      ? allRatings.reduce((sum, rate) => sum + rate, 0) / allRatings.length
      : 0;

  // Minimum vote threshold (m)
  const m = 5; // standard value used in Bayesian formulas

  // Apply Bayesian Weighted Rating
  const usersWithRatings = users.map((user) => {
    const userRatings = ratingsMap[user.id] || [];
    const v = userRatings.length; // number of reviews

    const avgRating =
      v > 0 ? userRatings.reduce((sum, rate) => sum + rate, 0) / v : 0;

    // ⭐ Bayesian Weighted Rating Formula
    const weightedRating =
      v > 0 ? (v / (v + m)) * avgRating + (m / (v + m)) * globalAvg : 0;

    return {
      ...user,
      totalReviews: v,
      avgRating: parseFloat(avgRating.toFixed(1)),
      weightedRating: parseFloat(weightedRating.toFixed(2)),
    };
  });

  // Sort by weighted rating (best first)
  usersWithRatings.sort((a, b) => b.weightedRating - a.weightedRating);

  // Pagination
  const paginatedUsers = usersWithRatings.slice(skip, skip + limit);

  return {
    meta: { page, limit, total: usersWithRatings.length },
    data: paginatedUsers,
  };
};

const getCleanerById = async (id: string) => {
  // 1️⃣ Fetch cleaner details
  const user = await prisma.user.findFirst({
    where: { id, role: UserRole.CLEANER },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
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
          businessImages: true,
        },
      },
    },
  });

  if (!user) throw new Error("Cleaner not found");

  // 2️⃣ Fetch all reviews for this cleaner
  const reviews = await prisma.rating.findMany({
    where: { cleanerId: id },
    select: {
      id: true,
      rating: true,
      message: true, // ✅ corrected
      createdAt: true,
      owner: { // reviewer info
        select: {
          id: true,
          firstName: true,
          lastName: true,
          profileImage: true,
        },
      },
    },
  });

  const totalReviews = reviews.length;

  // 3️⃣ Calculate average rating and Bayesian weighted rating
  const R = totalReviews > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
    : 0;

  const allRatings = await prisma.rating.findMany({ select: { rating: true } });
  const C = allRatings.length > 0
    ? allRatings.reduce((sum, r) => sum + r.rating, 0) / allRatings.length
    : 0;

  const m = 5;
  const weightedRating = totalReviews > 0
    ? (totalReviews / (totalReviews + m)) * R + (m / (totalReviews + m)) * C
    : 0;

  // 4️⃣ Return response
  return {
    cleaner: user,
    ratingSummary: {
      totalReviews,
      weightedRating: parseFloat(weightedRating.toFixed(2)),
    },
    reviews,
  };
};


const CleanerStats = async (userId: string) => {
  const cleaner = await prisma.cleaner.findUnique({
    where: { userId },
    include: {
      user: {
        include: {
          cleaners: true,
        },
      },
    },
  });

  if (!cleaner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  const totalOrder = await prisma.offer.count({
    where: {
      senderId: userId,
    },
  });
  const activeOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      offerStatus: OfferStatus.ACCEPTED,
    },
  });

  const completedOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      offerStatus: OfferStatus.COMPLETED,
    },
  });

  const cancelledOrder = await prisma.offer.count({
    where: {
      senderId: userId,
      offerStatus: OfferStatus.CANCELLED,
    },
  });

  return {
    balance: cleaner.user.cleaners[0].wallet,
    totalOrder,
    activeOrder,
    completedOrder,
    cancelledOrder,
  };
};

export const CleanerService = {
  getCleaner,
  CleanerStats,
  getCleanerById,
};
