import Stripe from "stripe";
import prisma from "../../../shared/prisma";
import stripe from "../stripe";
import emailSender from "../../emailSender/emailSender";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";

export const updateStripeAccountStatus = async (stripeAccountId: string) => {
  try {
    // Fetch Stripe account details
    const account = await stripe.accounts.retrieve(stripeAccountId);

    console.log(account);

    return account;
  } catch (error) {
    console.error("Error updating Stripe account status:", error);
    throw new Error("Failed to update Stripe account status");
  }
};

export const updateStripeAccount = async (stripeAccountId: string) => {
  try {
    // Fetch Stripe account details
    const account = await stripe.accounts.retrieve(stripeAccountId);

    await prisma.user.update({
      where: {
        email: account.email ?? undefined,
      },
      data: {
        profileCompleted: true,
      },
    });

    return account;
  } catch (error) {
    console.error("Error updating Stripe account status:", error);
    throw new Error("Failed to update Stripe account status");
  }
};
