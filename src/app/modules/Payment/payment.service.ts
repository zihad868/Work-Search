import { checkPaymentStatus, createPaymentIntent } from "../../../helpars/stripe/stripe";
import { ICardPaymentDetails } from "./payment.interface";

const CreatePaymentIntent = async (
  userId: string,
  payload: ICardPaymentDetails
) => {
  const { amount, paymentMethodId } = payload;
  const paymentIntent = await createPaymentIntent(
    amount,
    paymentMethodId
  );
  return paymentIntent;
};

const PaymentStatus = async (userId: string, paymentIntentId: string) => {
  const PaymentStatustus = await checkPaymentStatus(paymentIntentId);

  return PaymentStatustus;
};

export const PaymentServices = {
  CreatePaymentIntent,
  PaymentStatus,
};
