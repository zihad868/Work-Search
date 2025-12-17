import prisma from "../../../shared/prisma";
import { Prisma } from "@prisma/client";
import { paginationHelpers } from "../../../utils/paginationHelper";
import { IPaginationOptions } from "../../../interfaces/paginations";

const createSupport = async (userId: string, query: string) => {
  const result = await prisma.support.create({
    data: {
      userId,
      query,
    },
  });
  return result;
};

const getAllSupports = async (
  filters: { searchTerm?: string },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm } = filters;

  const andConditions: Prisma.SupportWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { query: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  const whereConditions: Prisma.SupportWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.support.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      sortBy && sortOrder
        ? { [sortBy]: sortOrder }
        : {
            createdAt: "desc",
          },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          profileImage: true,
        },
      },
    },
  });

  const total = await prisma.support.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: result,
  };
};

export const SupportService = {
  createSupport,
  getAllSupports,
};
