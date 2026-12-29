import { Router } from "express";

import { prisma } from "../../../../config/prisma/prisma.js";

import {
    authMiddleware,
} from "../../../auth/interface/http/auth.middleware.js";

import {
    adminMiddleware,
} from "./admin.middleware.js";

import {
    createPrismaDashboardRepository,
} from "../../infrastructure/persistence/prisma-dashboard.repository.js";

import {
    createGetDashboardStats,
} from "../../application/use-cases/get-dashboard-stats.js";

import {
    createAdminDashboardController,
} from "./admin-dashboard.controller.js";

import {
    createPrismaOrderRepository,
} from "../../../order/infrastructure/persistence/prisma-order.repository.js";

import { createPrismaProductRepository } from "../../../products/infrastructure/persistence/prisma-product.repository.js";
import { listProducts } from "../../../products/application/use-cases/list-products.js";
import { createAdminProductController } from "../../../products/interface/http/admin-product.controller.js";

import {
    createAdminOrderController,
} from "../../../order/interface/http/admin-order.controller.js";

const router = Router();

const dashboardRepository =
    createPrismaDashboardRepository(prisma);

const getDashboardStats =
    createGetDashboardStats(dashboardRepository);

const controller =
    createAdminDashboardController(getDashboardStats);

const orderRepository = createPrismaOrderRepository(prisma);

const orderController = createAdminOrderController(
    orderRepository,
);

const productRepository = createPrismaProductRepository(prisma);
const productController = createAdminProductController(listProducts(productRepository));

router.get(
    "/products",
    authMiddleware,
    adminMiddleware,
    productController.list,
);

router.get(
    "/dashboard",
    authMiddleware,
    adminMiddleware,
    controller.getStats,
);

router.get(
    "/orders",
    authMiddleware,
    adminMiddleware,
    orderController.list,
);

router.get(
    "/orders/:orderId",
    authMiddleware,
    adminMiddleware,
    orderController.get,
);

router.patch(
    "/orders/:orderId/status",
    authMiddleware,
    adminMiddleware,
    orderController.updateStatus,
);


export { router as adminRoutes };