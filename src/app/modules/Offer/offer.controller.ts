import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import { OfferService } from "./offer.service";
import { paginationFields } from "../../../constants/pagination";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";

const CleanerOffer = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const options = pick(req.query, paginationFields);
  const filters = pick(req.query, ["searchTerm", "status"]);

  const result = await OfferService.CleanerOffer(userId, filters, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Retrive cleaner offers successfully",
    meta: result.meta,
    data: result.data,
  });
});

const OwnerOffer = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  const options = pick(req.query, paginationFields);
  const filters = pick(req.query, ["searchTerm", "status"]);

  const result = await OfferService.OwnerOffer(userId, filters, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Retrive owner offers successfully",
    meta: result.meta,
    data: result.data,
  });
});

export const OfferController = {
  CleanerOffer,
  OwnerOffer,
};
