import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import {
  BalanceTransferCleaner,
  checkPaymentStatus,
  createPaymentIntent,
  generateAccountLink,
  updateStripeAccountStatus,
} from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";
import prisma from "../../../shared/prisma";
import { Offer, PaymentStatus, Prisma } from "@prisma/client";
import { IPaginationOptions } from "../../../interfaces/paginations";
import { paginationHelpers } from "../../../utils/paginationHelper";

const CreateOwnerPayment = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { offerId, paymentMethodId } = payload;

  console.log(offerId, paymentMethodId);

  const owner = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    include: {
      owners: true,
    },
  });

  if (!owner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Owner not found");
  }

  const offer = await prisma.offer.findUnique({
    where: {
      id: offerId,
    },
  });

  if (!offer) {
    throw new ApiError(httpStatus.NOT_FOUND, "Offer not found");
  }

  if (offer.paymentStatus === PaymentStatus.COMPLETED) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Payment already completed");
  }

  const paymentIntent = await createPaymentIntent(offer.price, paymentMethodId);
  const PaymentStatustus = await checkPaymentStatus(paymentIntent.id);

  if (PaymentStatustus.status === "succeeded") {
    const tx = await prisma.$transaction(async (tx) => {
      //
      await tx.offer.update({
        where: {
          id: offerId,
        },
        data: {
          paymentStatus: PaymentStatus.COMPLETED,
        },
      });

      // Update Owner wallet (Sender)
      await tx.owner.update({
        where: {
          userId: userId,
        },
        data: {
          wallet: {
            increment: offer.price,
          },
        },
      });

      // Create payment record
      await tx.ownerPayment.create({
        data: {
          offerId: offerId,
          senderId: userId,
          receiverId: offer.receiverId,
          price: offer.price,
        },
      });
    });
  }

  return PaymentStatustus;
};

const StripeGenerateOnboardingLink = async (userId: string) => {
  const cleaner = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    include: {
      cleaners: true,
    },
  });

  if (!cleaner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  const stripeAccountId = cleaner.cleaners[0]?.stripeAccountId;

  if (stripeAccountId) {
    const account = await updateStripeAccountStatus(stripeAccountId);
    if (account.charges_enabled) {
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          profileCompleted: true,
        },
      });
      return "Profile already completed";
    }
  }

  if (cleaner.profileCompleted === true) {
    return "Profile already completed";
  }

  const generateAccount = await generateAccountLink(stripeAccountId || "");
  return generateAccount;
};

const RetriveOwnerTransaction = async (
  userId: string,
  filters: {
    searchTerm?: string;
    price?: number;
  },
  options: IPaginationOptions
) => {
  const { limit, page, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);
  const { searchTerm, price } = filters;

  const andConditions: Prisma.OwnerPaymentWhereInput[] = [{ senderId: userId }];

  if (price) {
    andConditions.push({
      price: price,
    });
  }

  const whereConditions =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const payment = await prisma.ownerPayment.findMany({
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

  const total = await prisma.ownerPayment.count({
    where: {
      AND: andConditions,
    },
  });

  return {
    meta: {
      total,
      page,
      limit,
    },
    data: payment,
  };
};

const TransferBalance = async (ownerId: string, offerId: string) => {
  const offer = await prisma.offer.findUnique({
    where: {
      id: offerId,
    },
  });

  if (!offer) {
    throw new ApiError(httpStatus.NOT_FOUND, "Offer not found");
  }

  if (offer.paymentStatus !== PaymentStatus.COMPLETED) {
    throw new ApiError(httpStatus.BAD_REQUEST, "You don't pay for this offer");
  }

  if (offer.receiverId !== ownerId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Unauthorized to access");
  }

  const cleaner = await prisma.user.findUnique({
    where: {
      id: offer.senderId,
    },
    include: {
      cleaners: true,
    },
  });

  if (!cleaner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  if (cleaner?.profileCompleted === false) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Profile not completed");
  }

  const owner = await prisma.user.findUnique({
    where: {
      id: ownerId,
    },
    include: {
      owners: true,
    },
  });

  if (!owner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Owner not found");
  }

  if (offer.price > owner.owners[0]?.wallet) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Insufficient balance");
  }

  const transfer = await BalanceTransferCleaner(
    offer.price,
    cleaner.cleaners[0]?.stripeAccountId || ""
  );

  console.log(transfer);
};

export const PaymentServices = {
  CreateOwnerPayment,
  StripeGenerateOnboardingLink,
  RetriveOwnerTransaction,
  TransferBalance,
};
