import express from "express";

import { AuthRoutes } from "../modules/Auth/auth.routes";
import { AdminRoutes } from "../modules/Admin/admin.routes";
import { CleanerRoutes } from "../modules/Cleaner/cleaner.routes";
import { UploadRoutes } from "../modules/uploadFile/upload.routes";
import { OfferRoutes } from "../modules/Offer/offer.routes";

const router = express.Router();

const moduleRoutes = [
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/admin",
    route: AdminRoutes,
  },
  {
    path: "/cleaner",
    route: CleanerRoutes,
  },
  {
    path: "/offer",
    route: OfferRoutes,
  },
  {
    path: "/upload",
    route: UploadRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
