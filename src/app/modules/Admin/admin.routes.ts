import { UserRole } from "@prisma/client";
import express from "express";
import { upload } from "../../../helpars/file/fileUploader";
import auth from "../../middlewares/auth";
import { AdminController } from "./admin.controller";

const router = express.Router();

const singleUpload = upload.single("image");

router.patch(
  "/update-status/:id",
  auth(UserRole.ADMIN),
  AdminController.updateStatus
);

router.get("/get-users", AdminController.allUsers);

export const AdminRoutes = router;
