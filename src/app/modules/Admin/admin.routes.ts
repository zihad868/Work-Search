import { UserRole } from "@prisma/client";
import express from "express";
import { upload } from "../../../helpars/file/fileUploader";
import auth from "../../middlewares/auth";
import { AdminController } from "./admin.controller";

const router = express.Router();

const singleUpload = upload.single("image");

router.get("/get-users", AdminController.allUsers);
router.get("/get-cleaners", AdminController.GetCleaners);
router.get("/admin-stats", AdminController.AdminStats);

router.patch(
  "/update-status/:id",
  auth(UserRole.ADMIN),
  AdminController.updateStatus
);

router.patch(
  "/approved/:id",
  // auth(UserRole.ADMIN),
  AdminController.AdminApproped
);



export const AdminRoutes = router;
