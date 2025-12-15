import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import {
  checkPaymentStatus,
  createPaymentIntent,
  generateAccountLink,
  updateStripeAccountStatus,
} from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";
import prisma from "../../../shared/prisma";
import { PaymentStatus } from "@prisma/client";

const CreatePaymentIntent = async (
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

      // Update owner wallet
      // await tx.user.update({
      //   where: { id: userId },
      //   data: {
      //     owners: {
      //       update: {
      //         where: { id: owner?.owners[0]?.id },
      //         data: {
      //           wallet: { increment: offer.price },
      //         },
      //       },
      //     },
      //   },
      // });

      // Create payment record
      await tx.offerPayment.create({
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

export const PaymentServices = {
  CreatePaymentIntent,
  StripeGenerateOnboardingLink,
};
