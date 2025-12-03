import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { AuthController } from "./auth.controller";
import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";

const router = express.Router();

const fileUpload = s3Uploader.single("file");

router.post("/register-owner", AuthController.registerOwner);
router.post("/register-cleaner", AuthController.registerCleaner);
router.post("/login-email-password", AuthController.loginUser);

router.post("/forgot-password", AuthController.forgetPassword);

router.patch("/reset-password", auth(), AuthController.resetPassword);

router.patch("/verify-otp", AuthController.verifyUserByOTP);

router.patch(
  "/logout",
  auth(UserRole.ADMIN, UserRole.CLENER, UserRole.OWNER),
  AuthController.logOutUser
);

router.patch(
  "/update-owner",
  auth(UserRole.OWNER),
  fileUpload,
  AuthController.updateOwner
);

router.get("/refresh-token", AuthController.refreshToken);

router.get(
  "/owner-profile",
  auth(UserRole.ADMIN, UserRole.CLENER, UserRole.OWNER),
  AuthController.getOwnerProfile
);

export const AuthRoutes = router;
