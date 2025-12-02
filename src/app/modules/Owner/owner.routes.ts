import { UserRole } from "@prisma/client";
import express from "express";
import { upload } from "../../../helpars/file/fileUploader";
import auth from "../../middlewares/auth";
import { OwnerController } from "./owner.controller";

const router = express.Router();

const singleUpload = upload.single("image");

export const OwnerRoutes = router;
