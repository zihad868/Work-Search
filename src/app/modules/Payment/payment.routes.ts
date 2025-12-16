import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.get(
  "/retrieve-owner-transactions",
  auth(UserRole.OWNER),
  PaymentController.RetriveOwnerTransaction
);

router.post(
  "/create-payment-intent",
  auth(),
  PaymentController.CreatePaymentIntent
);

router.get(
  "/stripe-generate-onboarding-link",
  auth(UserRole.CLEANER),
  PaymentController.StripeGenerateOnboardingLink
);

export const PaymentRoutes = router;
