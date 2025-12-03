import { Request, Response } from "express";
import httpStatus from "http-status";
import config from "../../../config";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { AuthServices } from "./auth.service";
import { fileUploadToS3 } from "../../../helpars/s3Bucket/fileUploadToS3";

const registerOwner = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.registerOwner(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Register owner successfully",
    data: result,
  });
});

const registerCleaner = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.registerCleaner(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Register cleaner successfully",
    data: result,
  });
});

const verifyUserByOTP = catchAsync(async (req: Request, res: Response) => {
  const { email, otp } = req.body;

  const result = await AuthServices.verifyUserByOTP(email, otp);

  res.cookie("token", result.accessToken, {
    secure: config.env === "production",
    httpOnly: true,
    sameSite: "none",
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User verified successfully",
    data: result,
  });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const refreshToken = req.headers.authorization;

  const result = await AuthServices.refreshToken(refreshToken as string);

  res.cookie("token", result.accessToken, {
    secure: config.env === "production",
    httpOnly: true,
    sameSite: "none",
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Token refreshed successfully",
    data: result,
  });
});

const loginUser = catchAsync(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const result = await AuthServices.loginUser(email, password);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result.data,
  });
});

// get user profile
const getOwnerProfile = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;

  const result = await AuthServices.getOwnerProfile(user?.email);
  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "User profile retrieved successfully",
    data: result,
  });
});

const forgetPassword = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;

  const result = await AuthServices.forgetPassword(email);
  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Forget password OTP sent successfully",
    data: result,
  });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const { password } = req.body;
  const user = req.user;

  const result = await AuthServices.resetPassword(user?.email, password);

  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Password reset successfully",
    data: result,
  });
});

const logOutUser = catchAsync(async (req: Request, res: Response) => {
  const email = req.body.email;

  const result = await AuthServices.logOutUser(email);

  res.clearCookie("token", {
    secure: config.env === "production",
    httpOnly: true,
    sameSite: "none",
  });

  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Logged out successfully",
    data: result,
  });
});

const updateOwner = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user.id;
  let profileImage = "";

  if (req.file) {
    const file = req.file;

    const uploadedUrl = await fileUploadToS3(
      "profile",
      "owner",
      file.originalname,
      file.mimetype,
      file.path
    );

    profileImage = uploadedUrl;
  }

  const parsedData = JSON.parse(req.body.data);

  const productData = { ...parsedData, profileImage: profileImage };

  const result = await AuthServices.updateOwner(userId, productData);
  sendResponse(res, {
    success: true,
    statusCode: 201,
    message: "Owner profile update successfully",
    data: result,
  });
});

export const AuthController = {
  registerOwner,
  registerCleaner,
  verifyUserByOTP,
  refreshToken,
  loginUser,
  getOwnerProfile,
  forgetPassword,
  resetPassword,
  logOutUser,
  updateOwner,
};
