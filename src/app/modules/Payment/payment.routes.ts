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

router.get(
  "/stripe-generate-onboarding-link",
  auth(UserRole.CLEANER),
  PaymentController.StripeGenerateOnboardingLink
);

router.post(
  "/create-owner-payment",
  auth(),
  PaymentController.CreateOwnerPayment
);

router.post(
  "/transfer-balance/:offerId",
  auth(UserRole.OWNER),
  PaymentController.TransferBalance
);

export const PaymentRoutes = router;
