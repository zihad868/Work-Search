import { UserRole } from "@prisma/client";
import express from "express";
import auth from "../../middlewares/auth";
import { s3Uploader } from "../../../helpars/s3Bucket/fileUploadToS3";
import { OfferController } from "./offer.controller";

const router = express.Router();

router.get(
  "/cleaner-offer",
  auth(UserRole.CLENER),
  OfferController.CleanerOffer
);

router.get("/owner-offer", auth(UserRole.OWNER), OfferController.OwnerOffer);

export const OfferRoutes = router;
