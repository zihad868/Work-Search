import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import {
  checkPaymentStatus,
  createPaymentIntent,
} from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";
import prisma from "../../../shared/prisma";
import { PaymentStatus } from "@prisma/client";

const CreatePaymentIntent = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { offerId, paymentMethodId } = payload;

  const offer = await prisma.offer.findUnique({
    where: {
      id: offerId,
    },
  });

  if (!offer) {
    throw new ApiError(httpStatus.NOT_FOUND, "Offer not found");
  }

  const paymentIntent = await createPaymentIntent(offer.price, paymentMethodId);
  const PaymentStatustus = await checkPaymentStatus(paymentIntent.id);

  if (PaymentStatustus.status === "succeeded") {
    await prisma.offer.update({
      where: {
        id: offerId,
      },
      data: {
        paymentStatus: PaymentStatus.COMPLETED,
      },
    });
  }

  return PaymentStatustus;
};

export const PaymentServices = {
  CreatePaymentIntent,
};
