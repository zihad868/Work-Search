import { OfferStatus, Prisma } from "@prisma/client";
import { IPaginationOptions } from "../../../interfaces/paginations";
import prisma from "../../../shared/prisma";
import { paginationHelpers } from "../../../utils/paginationHelper";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import { socketInstance } from "../../../helpars/Socket/socketHandler";

const CleanerOffer = async (
  userId: string,
  filters: {
    searchTerm?: string;
    status?: OfferStatus;
  },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm } = filters;

  const andConditions: Prisma.OfferWhereInput[] = [{ senderId: userId }];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { title: { contains: searchTerm, mode: "insensitive" } },
        { description: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (filters.status) {
    andConditions.push({
      status: filters.status,
    });
  }

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const users = await prisma.offer.findMany({
    where: {
      ...whereConditions,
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

  const total = await prisma.offer.count({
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

const OwnerOffer = async (
  userId: string,
  filters: {
    searchTerm?: string;
    status?: OfferStatus;
  },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm } = filters;

  const andConditions: Prisma.OfferWhereInput[] = [{ receiverId: userId }];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { title: { contains: searchTerm, mode: "insensitive" } },
        { description: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  // If status
  if (filters.status) {
    andConditions.push({
      status: filters.status,
    });
  }

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const users = await prisma.offer.findMany({
    where: {
      ...whereConditions,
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

  const total = await prisma.offer.count({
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

const WorkBeforeUploadImage = async (id: string, workBefore: string[]) => {
  const offer = await prisma.offer.findUnique({
    where: {
      id: id,
    },
  });

  if (!offer) {
    throw new ApiError(httpStatus.NOT_FOUND, "Offer not found");
  }

  // if (offer.workStarted === true) {
  //   return { message: "You have already started the work" };
  // }

  const cleaner = await prisma.user.findUnique({
    where: {
      id: offer.senderId,
    },
  });

  if (!cleaner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  if (!cleaner.accessToken) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  // Socket connection
  // socketInstance(cleaner.accessToken);

  const work = await prisma.offer.update({
    where: {
      id: offer.id,
    },
    data: {
      beforeWorkPhoto: workBefore,
      workStarted: true,
    },
  });

  return { work };
};

const WorkAfterUploadImage = async (id: string, workAfter: string[]) => {
  const offer = await prisma.offer.findUnique({
    where: {
      id: id,
    },
  });

  if (!offer) {
    throw new ApiError(httpStatus.NOT_FOUND, "Offer not found");
  }

  if (offer.workFinished === true) {
    return { message: "You have already finished the work" };
  }

  const work = await prisma.offer.update({
    where: {
      id: offer.id,
    },
    data: {
      afterWorkPhoto: workAfter,
      // status: OfferStatus.COMPLETED,
      workFinished: true,
    },
  });

  return { work };
};

export const OfferService = {
  CleanerOffer,
  OwnerOffer,
  WorkBeforeUploadImage,
  WorkAfterUploadImage,
};
