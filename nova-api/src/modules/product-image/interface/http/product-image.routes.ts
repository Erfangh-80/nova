import { Router } from "express";
import { prisma } from "../../../../config/prisma/prisma.js";
import { authMiddleware } from "../../../auth/interface/http/auth.middleware.js";
import { adminMiddleware } from "../../../admin/interface/http/admin.middleware.js";
import { createPrismaProductImageRepository } from "../../infrastructure/persistence/prisma-product-image.repository.js";
import { filesystemProductImageStorage } from "../../infrastructure/storage/filesystem-product-image-storage.js";
import { uploadProductImages } from "../../infrastructure/storage/product-image-upload.middleware.js";
import { createProductImageController } from "./product-image.controller.js";

const router = Router();
const repository = createPrismaProductImageRepository(prisma);
const controller = createProductImageController(repository, filesystemProductImageStorage);

// Stable, public content URL. The identifier is resolved to a database row; no file path is accepted.
router.get("/media/products/:imageId", controller.content);
router.get("/products/:productId/images", controller.list);
router.get("/products/:productId/images/:imageId", controller.get);

router.post("/products/:productId/images", authMiddleware, adminMiddleware, uploadProductImages("file", false), controller.add);
router.put("/products/:productId/images/:imageId/file", authMiddleware, adminMiddleware, uploadProductImages("file", false), controller.replace);
router.patch("/products/:productId/images/order", authMiddleware, adminMiddleware, controller.reorder);
router.patch("/products/:productId/images/:imageId/primary", authMiddleware, adminMiddleware, controller.setPrimary);
router.patch("/products/:productId/images/:imageId", authMiddleware, adminMiddleware, controller.update);
router.delete("/products/:productId/images/:imageId", authMiddleware, adminMiddleware, controller.delete);

export { router as productImageRoutes };
