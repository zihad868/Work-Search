import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { PaymentServices } from "./payment.service";
import pick from "../../../shared/pick";
import { paginationFields } from "../../../constants/pagination";

const CreateOwnerPayment = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const result = await PaymentServices.CreateOwnerPayment(userId, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment intent created successfully",
    data: result,
  });
});

const StripeGenerateOnboardingLink = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await PaymentServices.StripeGenerateOnboardingLink(userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Stripe onboarding link generated successfully",
      data: result,
    });
  }
);

const RetriveOwnerTransaction = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user.id;

    const options = pick(req.query, paginationFields);
    const filters = pick(req.query, ["searchTerm", "price"]);

    const result = await PaymentServices.RetriveOwnerTransaction(
      userId,
      filters,
      options
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Transaction retrieved successfully",
      data: result,
    });
  }
);

const TransferBalance = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const offerId = req.params.offerId;
  const result = await PaymentServices.TransferBalance(userId, offerId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Balance transfer successfully",
    data: result,
  });
});

export const PaymentController = {
  CreateOwnerPayment,
  StripeGenerateOnboardingLink,
  RetriveOwnerTransaction,
  TransferBalance,
};
