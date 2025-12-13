import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { PaymentServices } from "./payment.service";

const CreatePaymentIntent = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const result = await PaymentServices.CreatePaymentIntent(userId, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment intent created successfully",
    data: result,
  });
});

const PaymentStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;

  const { paymentIntentId } = req.body;

  const result = await PaymentServices.PaymentStatus(userId, paymentIntentId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment status checked successfully",
    data: result,
  });
});

export const PaymentController = {
  CreatePaymentIntent,
  PaymentStatus
};
