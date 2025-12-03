import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import { paginationFields } from "../../../constants/pagination";
import { CleanerService } from "./cleaner.service";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";

const getCleaner = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, paginationFields);
  const filters = pick(req.query, ["searchTerm", "role"]);

  const result = await CleanerService.getCleaner(filters, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All cleaners retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

export const CleanerController = {
  getCleaner,
};
