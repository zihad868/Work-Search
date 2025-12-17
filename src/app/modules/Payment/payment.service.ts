import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import {
  BalanceTransferCleaner,
  checkPaymentStatus,
  createPaymentIntent,
  createStripeAccount,
  generateAccountLink,
  updateStripeAccountStatus,
} from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";
import prisma from "../../../shared/prisma";
import { Offer, OfferStatus, PaymentStatus, Prisma } from "@prisma/client";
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
          offerStatus: OfferStatus.ACCEPTED,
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
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    include: {
      cleaners: true,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  const stripeAccountId = user.stripeAccountId;


  if (stripeAccountId) {
    const account = await updateStripeAccountStatus(stripeAccountId);
    if (account.charges_enabled && account.details_submitted) {
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          stripeDetailsSubmitted: true,
          stripePayoutsEnabled: true,
        },
      });
      return "Profile already completed";
    }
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

const TransferBalance = async (cleanerId: string, amount: number) => {

  const cleaner = await prisma.user.findUnique({
    where: {
      id: cleanerId,
    },
    include: {
      cleaners: true,
    },
  });

  if (!cleaner) {
    throw new ApiError(httpStatus.NOT_FOUND, "Cleaner not found");
  }

  if (!cleaner.stripeDetailsSubmitted && !cleaner.stripePayoutsEnabled) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Stripe account not completed");
  }

  if (cleaner.cleaners[0]?.wallet < amount) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Insufficient balance");
  }



  const transfer = await BalanceTransferCleaner(
    amount,
    cleaner.stripeAccountId || ""
  );

  if (transfer.id) {
    // If Clener need to update wallet
    await prisma.cleaner.update({
      where: {
        userId: cleanerId,
      },
      data: {
        wallet: {
          decrement: amount,
        },
      },
    });
  
    // Create transfer record
    await prisma.cleanerPayment.create({
      data: {
        userId: cleanerId,
        price: amount,
        transferId: transfer.id,
      },
    });
  }

  return transfer;
};

export const PaymentServices = {
  CreateOwnerPayment,
  StripeGenerateOnboardingLink,
  RetriveOwnerTransaction,
  TransferBalance,
};
