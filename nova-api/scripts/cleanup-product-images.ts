import "dotenv/config";
import { prisma } from "../src/config/prisma/prisma.js";
import { filesystemProductImageStorage } from "../src/modules/product-image/infrastructure/storage/filesystem-product-image-storage.js";

const apply = process.argv.includes("--apply");
const graceHours = Number(process.env.PRODUCT_IMAGE_ORPHAN_GRACE_HOURS ?? 24);
if (!Number.isFinite(graceHours) || graceHours < 1) throw new Error("PRODUCT_IMAGE_ORPHAN_GRACE_HOURS must be at least 1");

async function main() {
    await prisma.$connect();
    const rows = await prisma.productImage.findMany({ select: { id: true, productId: true, storageKey: true, isPrimary: true } });
    const physical = await filesystemProductImageStorage.list();
    const referenced = new Set(rows.map((row) => row.storageKey));
    const physicalKeys = new Set(physical.map((item) => item.storageKey));
    const missing = rows.filter((row) => !physicalKeys.has(row.storageKey));
    const cutoff = Date.now() - graceHours * 60 * 60 * 1000;
    const orphans = physical.filter((item) => !referenced.has(item.storageKey) && item.lastModified.getTime() < cutoff);

    console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", databaseImages: rows.length, physicalFiles: physical.length, missingRecords: missing.length, orphanFilesEligible: orphans.length, graceHours }, null, 2));
    if (!apply) return;

    for (const row of missing) {
        await prisma.$transaction(async (tx) => {
            await tx.productImage.deleteMany({ where: { id: row.id } });
            if (row.isPrimary) {
                const next = await tx.productImage.findFirst({ where: { productId: row.productId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }] });
                if (next) await tx.productImage.update({ where: { id: next.id }, data: { isPrimary: true } });
            }
        });
    }
    for (const item of orphans) await filesystemProductImageStorage.delete(item.storageKey);
    console.log(`Reconciled ${missing.length} missing database records and removed ${orphans.length} orphan files.`);
}

main().catch((error: unknown) => { console.error("Product image cleanup failed:", error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
