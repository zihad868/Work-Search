import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.post(
  "/create-payment-intent",
  auth(),
  PaymentController.CreatePaymentIntent
);

router.post(
  "/payment-status",
  auth(),
  PaymentController.PaymentStatus
);

export const PaymentRoutes = router;
