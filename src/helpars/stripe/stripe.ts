import Stripe from "stripe";
import config from "../../config";

const stripe = new Stripe(config.stripe.stripe_secret_key as string, {
  apiVersion: "2024-12-18.acacia" as any,
});

export const createPaymentIntent = async (
  amount: number,
  paymentMethodId: string
) => {
  try {
    if (amount <= 0) throw new Error("Invalid amount");

    // Convert to cents
    const amountInCents = Math.round(amount * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: "usd",
      payment_method: paymentMethodId,
      confirm: true,
      return_url: "http://localhost:3000/payment/success", 
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never",
      },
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

export const transferToCleaner = async (
  amount: number,
  cleanerStripeAccountId: string
) => {
  try {
    if (!amount || amount <= 0) throw new Error("Invalid amount");
    if (!cleanerStripeAccountId) throw new Error("Cleaner Stripe Account ID required");

    // Stripe expects amount in cents as an integer
    const amountInCents = Math.round(amount * 100);

    const transfer = await stripe.transfers.create({
      amount: amountInCents,
      currency: "usd",
      destination: cleanerStripeAccountId,
    });

    return transfer;
  } catch (error: any) {
    console.error("Error transferring to cleaner:", error);
    throw new Error(error.message || "Transfer failed");
  }
};


export default stripe;
