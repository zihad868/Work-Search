import Stripe from "stripe";
import config from "../../../config";

const stripe = new Stripe(config.stripe.stripe_secret_key as string, {
  apiVersion: "2024-12-18.acacia" as any,
});

export const createPaymentIntent = async (
  amount: number,
  number: string,
  exp_month: number,
  exp_year: number,
  cvc: string,
  orderId: string
) => {
  try {
    if (amount <= 0) throw new Error("Invalid amount");

    // Convert to cents
    const amountInCents = Math.round(amount * 100);

    // 1️⃣ Create a PaymentMethod using the card
    const paymentMethod = await stripe.paymentMethods.create({
      type: "card",
      card: {
        number,
        exp_month,
        exp_year,
        cvc,
      },
    });

    // 2️⃣ Create & confirm PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: "usd",
      payment_method: paymentMethod.id,
      confirm: true, // immediately confirm
      metadata: { orderId },
    });

    return paymentIntent;
  } catch (error: any) {
    console.error("Error creating payment intent:", error);
    throw new Error(error.message || "Payment failed");
  }
};

export const checkPaymentStatus = async (paymentIntentId: string) => {
  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    return {
      success: paymentIntent.status === "succeeded",
      status: paymentIntent.status,
    };
  } catch (error: any) {
    console.error("Error retrieving payment intent:", error);
    return { success: false, error: error.message };
  }
};

export default stripe;
