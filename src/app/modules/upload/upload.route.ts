import { Router } from "express";
import multer from "multer";
import { UploadController } from "./upload.controller";

const router = Router();

// Configure in-memory upload buffer (max 100MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
});

router.post("/video", upload.single("video"), UploadController.uploadVideo);

export const UploadRoutes = router;
