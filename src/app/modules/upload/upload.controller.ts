/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { cloudinary } from "../../config/cloudinary";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";

// Helper: Format seconds into MM:SS
const formatDuration = (seconds: number): string => {
  if (isNaN(seconds) || seconds <= 0) return "10:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

/**
 * Upload video file buffer directly to Cloudinary
 * Returns direct HTTPS secure URL and formatted duration
 */
const uploadVideo = catchAsync(async (req: Request, res: Response) => {
  const file = req.file;

  if (!file) {
    throw new AppError(httpStatus.BAD_REQUEST, "No video file provided");
  }

  const uploadResult = await new Promise<any>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder: "edutech/lessons",
      },
      (error, result) => {
        if (error) {
          reject(new AppError(httpStatus.INTERNAL_SERVER_ERROR, error.message || "Cloudinary upload failed"));
        } else {
          resolve(result);
        }
      }
    );
    stream.end(file.buffer);
  });

  const durationSec = Math.round(uploadResult.duration || 0);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Video uploaded to Cloudinary successfully",
    data: {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      duration: durationSec,
      durationFormatted: formatDuration(durationSec),
      bytes: uploadResult.bytes,
    },
  });
});

export const UploadController = {
  uploadVideo,
};
