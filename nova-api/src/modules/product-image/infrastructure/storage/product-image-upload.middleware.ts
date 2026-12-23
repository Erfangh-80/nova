import multer from "multer";
import type { NextFunction, Request, Response } from "express";
import { getProductImageLimits } from "../../application/services/process-product-image.js";

export function uploadProductImages(field: string, multiple: boolean) {
    return (req: Request, res: Response, next: NextFunction) => {
        const limits = getProductImageLimits();
        const uploader = multer({
            storage: multer.memoryStorage(),
            limits: { fileSize: limits.maxBytes, files: limits.maxFiles, fields: 20, parts: limits.maxFiles + 20 },
        });
        const middleware = multiple ? uploader.array(field, limits.maxFiles) : uploader.single(field);
        middleware(req, res, (error: unknown) => {
            if (!error) return next();
            if (error instanceof multer.MulterError) {
                const tooLarge = error.code === "LIMIT_FILE_SIZE";
                return res.status(tooLarge ? 413 : 400).json({
                    error: { code: tooLarge ? "IMAGE_TOO_LARGE" : "INVALID_UPLOAD", message: error.message },
                });
            }
            return next(error);
        });
    };
}
