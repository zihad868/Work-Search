import { UserRole } from "@prisma/client";
import express from "express";
import { upload } from "../../../helpars/file/fileUploader";
import auth from "../../middlewares/auth";

const router = express.Router();

const singleUpload = upload.single("image");

router.get("/get-cleaner", auth(), singleUpload);

export const CleanerRoutes = router;
