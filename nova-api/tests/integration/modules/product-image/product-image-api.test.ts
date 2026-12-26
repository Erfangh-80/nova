import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../../../../src/app.js";
import { prisma } from "../../../../src/config/prisma/prisma.js";
import { filesystemProductImageStorage } from "../../../../src/modules/product-image/infrastructure/storage/filesystem-product-image-storage.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");
const databaseName = new URL(connectionString).pathname.slice(1);
if (databaseName !== "nova_test_db") throw new Error(`Integration tests must use nova_test_db, received: ${databaseName}`);
const suffix = randomUUID();
const adminEmail = `product-image-admin-${suffix}@example.com`;
const userEmail = `product-image-user-${suffix}@example.com`;
const password = "StrongPassword123!";
let adminToken = "";
let userToken = "";
let categoryId = "";
const productIds: string[] = [];
const imageIds: string[] = [];
let storagePath: string;
const originalStoragePath = process.env.PRODUCT_IMAGE_STORAGE_PATH;

const auth = (token = adminToken) => ({ Authorization: `Bearer ${token}` });
async function png(width = 4, height = 3) {
    return sharp({ create: { width, height, channels: 3, background: "#e92323" } }).png().toBuffer();
}
async function createProduct(slug = `image-product-${randomUUID()}`) {
    const response = await request(app).post("/products").set(auth()).send({
        name: "Image test product", slug, price: "1000", stock: 10, categoryId, status: "PUBLISHED",
    });
    expect(response.status).toBe(201);
    productIds.push(response.body.data.id as string);
    return response.body.data;
}
async function upload(productId: string, file?: Buffer, key = randomUUID()) {
    const imageBytes = file ?? await png();
    return request(app).post(`/products/${productId}/images`).set(auth()).set("Idempotency-Key", key)
        .attach("file", imageBytes, { filename: "not-trusted.png", contentType: "image/png" });
}
async function addProductImage(productId: string) {
    const response = await upload(productId);
    expect(response.status).toBe(201);
    imageIds.push(response.body.data.id as string);
    return response.body.data;
}

beforeAll(async () => {
    storagePath = await mkdtemp(path.join(os.tmpdir(), "nova-product-images-"));
    process.env.PRODUCT_IMAGE_STORAGE_PATH = storagePath;
    await prisma.$connect();
    const adminRegister = await request(app).post("/auth/register").send({ email: adminEmail, password });
    expect(adminRegister.status).toBe(201);
    await prisma.user.update({ where: { email: adminEmail }, data: { role: "ADMIN" } });
    adminToken = (await request(app).post("/auth/login").send({ email: adminEmail, password })).body.data.accessToken as string;
    const userRegister = await request(app).post("/auth/register").send({ email: userEmail, password });
    expect(userRegister.status).toBe(201);
    userToken = (await request(app).post("/auth/login").send({ email: userEmail, password })).body.data.accessToken as string;
    const category = await request(app).post("/categories").set(auth()).send({ name: `Image category ${suffix}`, slug: `image-category-${suffix}` });
    expect(category.status).toBe(201);
    categoryId = category.body.data.id as string;
});

afterAll(async () => {
    try {
        for (const image of await prisma.productImage.findMany({ where: { productId: { in: productIds } }, select: { storageKey: true } })) {
            await filesystemProductImageStorage.delete(image.storageKey).catch(() => undefined);
        }
        await prisma.product.deleteMany({ where: { id: { in: productIds } } });
        if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } });
        await prisma.user.deleteMany({ where: { email: { in: [adminEmail, userEmail] } } });
    } finally {
        await prisma.$disconnect();
        await rm(storagePath, { recursive: true, force: true });
        if (originalStoragePath === undefined) delete process.env.PRODUCT_IMAGE_STORAGE_PATH;
        else process.env.PRODUCT_IMAGE_STORAGE_PATH = originalStoragePath;
    }
});

describe("Product image upload and lifecycle API", () => {
    it("requires authentication before reading multipart upload data", async () => {
        const product = await createProduct();
        const response = await request(app).post(`/products/${product.id}/images`).attach("file", await png(), { filename: "x.png", contentType: "image/png" });
        expect(response.status).toBe(401);
    });

    it("rejects authenticated non-admin upload", async () => {
        const product = await createProduct();
        const response = await request(app).post(`/products/${product.id}/images`).set(auth(userToken)).attach("file", await png(), { filename: "x.png", contentType: "image/png" });
        expect(response.status).toBe(403);
    });

    it("rejects unsupported, mismatched, and malformed image contents", async () => {
        const product = await createProduct();
        const svg = await request(app).post(`/products/${product.id}/images`).set(auth()).set("Idempotency-Key", randomUUID()).attach("file", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/ >"), { filename: "image.svg", contentType: "image/svg+xml" });
        expect(svg.status).toBe(400);
        const invalid = await request(app).post(`/products/${product.id}/images`).set(auth()).set("Idempotency-Key", randomUUID()).attach("file", Buffer.from("not png"), { filename: "image.png", contentType: "image/png" });
        expect(invalid.status).toBe(400);
        const mismatch = await request(app).post(`/products/${product.id}/images`).set(auth()).set("Idempotency-Key", randomUUID()).attach("file", await png(), { filename: "image.jpg", contentType: "image/jpeg" });
        expect(mismatch.status).toBe(400);
    });

    it("rejects upload beyond configured request limit", async () => {
        const product = await createProduct();
        const previous = process.env.PRODUCT_IMAGE_MAX_BYTES;
        process.env.PRODUCT_IMAGE_MAX_BYTES = "128";
        try {
            const response = await request(app).post(`/products/${product.id}/images`).set(auth()).set("Idempotency-Key", randomUUID()).attach("file", Buffer.alloc(1024), { filename: "large.png", contentType: "image/png" });
            expect(response.status).toBe(413);
            expect(response.body.error.code).toBe("IMAGE_TOO_LARGE");
        } finally { if (previous === undefined) delete process.env.PRODUCT_IMAGE_MAX_BYTES; else process.env.PRODUCT_IMAGE_MAX_BYTES = previous; }
    });

    it("rejects images beyond configured dimensions", async () => {
        const product = await createProduct();
        const previous = process.env.PRODUCT_IMAGE_MAX_WIDTH;
        process.env.PRODUCT_IMAGE_MAX_WIDTH = "2";
        try {
            const response = await upload(product.id, await png(4, 3));
            expect(response.status).toBe(400);
            expect(response.body.error.code).toBe("IMAGE_DIMENSIONS_EXCEEDED");
        } finally { if (previous === undefined) delete process.env.PRODUCT_IMAGE_MAX_WIDTH; else process.env.PRODUCT_IMAGE_MAX_WIDTH = previous; }
    });

    it("uploads image content, hides internal keys, and serves stable public WebP", async () => {
        const product = await createProduct();
        const response = await upload(product.id);
        expect(response.status).toBe(201);
        const image = response.body.data;
        imageIds.push(image.id as string);
        expect(image.url).toBe(`/media/products/${image.id}`);
        expect(image.mimeType).toBe("image/webp");
        expect(image.width).toBe(4);
        expect(image.storageKey).toBeUndefined();
        const imageRow = await prisma.productImage.findUnique({ where: { id: image.id }, select: { storageKey: true } });
        expect(imageRow).not.toBeNull();
        if (!imageRow) throw new Error("Uploaded image row was not persisted.");
        expect(imageRow.storageKey).toMatch(/^[0-9a-f-]+\.webp$/i);
        const storedBytes = await readFile(path.join(storagePath, imageRow.storageKey));
        expect(storedBytes.subarray(8, 12).toString()).toBe("WEBP");
        const content = await request(app).get(image.url);
        expect(content.status).toBe(200);
        expect(content.headers["content-type"]).toMatch(/image\/webp/);
        expect(content.headers["cache-control"]).toBe("public, max-age=0, must-revalidate");
        expect(content.headers["x-content-type-options"]).toBe("nosniff");
        expect(Buffer.from(content.body).subarray(8, 12).toString()).toBe("WEBP");
    });

    it("returns prior result for duplicate upload retries", async () => {
        const product = await createProduct();
        const key = randomUUID();
        const first = await upload(product.id, await png(), key);
        expect(first.status).toBe(201);
        const retry = await upload(product.id, await png(), key);
        expect(retry.status).toBe(200);
        expect(retry.body.data.id).toBe(first.body.data.id);
        expect(await prisma.productImage.count({ where: { productId: product.id } })).toBe(1);
    });

    it("creates a product and multiple ordered images in one multipart request", async () => {
        const productBody = { name: "Product with photos", slug: `with-photos-${randomUUID()}`, price: "2000", stock: 4, categoryId, status: "PUBLISHED" };
        const response = await request(app).post("/products").set(auth())
            .field("product", JSON.stringify(productBody))
            .field("primaryIndex", "1")
            .field("altTexts", JSON.stringify(["front", "side"]))
            .attach("images", await png(3, 3), { filename: "front.png", contentType: "image/png" })
            .attach("images", await png(5, 4), { filename: "side.png", contentType: "image/png" });
        expect(response.status).toBe(201);
        productIds.push(response.body.data.id as string);
        const images = response.body.data.images;
        expect(images).toHaveLength(2);
        expect(images[0].altText).toBe("front");
        expect(images[1].isPrimary).toBe(true);
        imageIds.push(...images.map((image: { id: string }) => image.id));
    });

    it("compensates stored files when product database creation fails", async () => {
        const before = (await filesystemProductImageStorage.list()).length;
        const response = await request(app).post("/products").set(auth())
            .field("product", JSON.stringify({ name: "Bad category", slug: `bad-cat-${randomUUID()}`, price: "2000", categoryId: randomUUID() }))
            .attach("images", await png(), { filename: "photo.png", contentType: "image/png" });
        expect(response.status).toBe(404);
        expect(response.body.error.code).toBe("CATEGORY_NOT_FOUND");
        expect(await filesystemProductImageStorage.list()).toHaveLength(before);
    });

    it("preserves existing images when product fields are updated", async () => {
        const product = await createProduct();
        const image = await addProductImage(product.id);
        const patch = await request(app).patch(`/products/${product.id}`).set(auth()).send({ name: "Updated product name" });
        expect(patch.status).toBe(200);
        expect(patch.body.data.images.map((item: { id: string }) => item.id)).toContain(image.id);
    });

    it("replaces one file while preserving the image identity and replaces safely on retry", async () => {
        const product = await createProduct();
        const image = await addProductImage(product.id);
        const initialRow = await prisma.productImage.findUnique({ where: { id: image.id }, select: { storageKey: true } });
        expect(initialRow).not.toBeNull();
        if (!initialRow) throw new Error("Uploaded image row was not persisted.");
        const initialPath = path.join(storagePath, initialRow.storageKey);
        await readFile(initialPath);
        const key = randomUUID();
        const replacePath = `/products/${product.id}/images/${image.id}/file`;
        const first = await request(app).put(replacePath).set(auth()).set("Idempotency-Key", key).attach("file", await png(6, 5), { filename: "replacement.png", contentType: "image/png" });
        expect(first.status).toBe(200);
        expect(first.body.data.id).toBe(image.id);
        expect(first.body.data.url).toBe(image.url);
        expect(first.body.data.width).toBe(6);
        await expect(readFile(initialPath)).rejects.toMatchObject({ code: "ENOENT" });
        const replacementRow = await prisma.productImage.findUnique({ where: { id: image.id }, select: { storageKey: true } });
        expect(replacementRow).not.toBeNull();
        if (!replacementRow) throw new Error("Replacement image row was not persisted.");
        expect((await readFile(path.join(storagePath, replacementRow.storageKey))).subarray(8, 12).toString()).toBe("WEBP");
        const retry = await request(app).put(replacePath).set(auth()).set("Idempotency-Key", key).attach("file", await png(), { filename: "replacement.png", contentType: "image/png" });
        expect(retry.status).toBe(200);
        expect(retry.body.data.width).toBe(6);
    });

    it("reorders the complete image set and rejects partial lists", async () => {
        const product = await createProduct();
        const a = await addProductImage(product.id);
        const b = await addProductImage(product.id);
        const reordered = await request(app).patch(`/products/${product.id}/images/order`).set(auth()).send({ imageIds: [b.id, a.id] });
        expect(reordered.status).toBe(200);
        expect(reordered.body.data.map((item: { id: string }) => item.id)).toEqual([b.id, a.id]);
        const partial = await request(app).patch(`/products/${product.id}/images/order`).set(auth()).send({ imageIds: [a.id] });
        expect(partial.status).toBe(400);
    });

    it("selects one primary, deletes images, and promotes next primary", async () => {
        const product = await createProduct();
        const a = await addProductImage(product.id);
        const b = await addProductImage(product.id);
        const select = await request(app).patch(`/products/${product.id}/images/${b.id}/primary`).set(auth());
        expect(select.status).toBe(200);
        expect((await prisma.productImage.findMany({ where: { productId: product.id, isPrimary: true } })).map((row) => row.id)).toEqual([b.id]);
        const bRow = await prisma.productImage.findUnique({ where: { id: b.id }, select: { storageKey: true } });
        expect(bRow).not.toBeNull();
        if (!bRow) throw new Error("Image row was not persisted.");
        const bPath = path.join(storagePath, bRow.storageKey);
        const deleted = await request(app).delete(`/products/${product.id}/images/${b.id}`).set(auth());
        expect(deleted.status).toBe(200);
        await expect(readFile(bPath)).rejects.toMatchObject({ code: "ENOENT" });
        expect((await prisma.productImage.findMany({ where: { productId: product.id, isPrimary: true } })).map((row) => row.id)).toEqual([a.id]);
        expect(await request(app).get(`/media/products/${b.id}`).then((res) => res.status)).toBe(404);
    });

    it("removes image files when the product is deleted", async () => {
        const product = await createProduct();
        const image = await addProductImage(product.id);
        const before = (await filesystemProductImageStorage.list()).length;
        const deleted = await request(app).delete(`/products/${product.id}`).set(auth());
        expect(deleted.status).toBe(200);
        expect(deleted.body.data).toEqual({ id: product.id, deleted: true, imageIds: [image.id] });
        expect(await filesystemProductImageStorage.list()).toHaveLength(before - 1);
        expect(await request(app).get(image.url).then((res) => res.status)).toBe(404);
    });
});
