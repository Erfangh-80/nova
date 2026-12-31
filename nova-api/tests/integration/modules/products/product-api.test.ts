import { randomUUID } from "node:crypto";

import request from "supertest";

import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it,
} from "vitest";

import app from "../../../../src/app.js";
import { prisma } from "../../../../src/config/prisma/prisma.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL is not defined");
}

const databaseName = new URL(connectionString).pathname.slice(1);

if (databaseName !== "nova_test_db") {
    throw new Error(
        `Integration tests must use nova_test_db, received: ${databaseName}`,
    );
}

const suffix = randomUUID();

const email = `product-api-${suffix}@example.com`;
const password = "StrongPassword123!";

const categoryId = randomUUID();
const secondCategoryId = randomUUID();
const thirdCategoryId = randomUUID();

const createdProductIds: string[] = [];
const extraUserEmails: string[] = [];

let accessToken: string;

async function createAuthenticatedUser(
    role: "USER" | "ADMIN" = "USER",
): Promise<{ email: string; accessToken: string }> {
    const userEmail = `admin-access-${randomUUID()}@example.com`;

    const register = await request(app)
        .post("/auth/register")
        .send({
            email: userEmail,
            password,
        });

    expect(register.status).toBe(201);

    await prisma.user.update({
        where: { email: userEmail },
        data: { role },
    });

    const login = await request(app)
        .post("/auth/login")
        .send({
            email: userEmail,
            password,
        });

    expect(login.status).toBe(200);

    extraUserEmails.push(userEmail);

    return {
        email: userEmail,
        accessToken: login.body.data.accessToken as string,
    };
}

async function createProduct(
    payload: Record<string, unknown> = {},
) {
    const response = await request(app)
        .post("/products")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
            name: "Mechanical Keyboard",
            slug: `mechanical-keyboard-${randomUUID().slice(0, 8)}`,
            description: "A mechanical keyboard",
            price: "1250000.00",
            stock: 10,
            status: "PUBLISHED",
            isActive: true,
            categoryId,
            ...payload,
        });

    if (response.status === 201) {
        createdProductIds.push(response.body.data.id as string);
    }

    return response;
}

describe("Products API", () => {
    beforeAll(async () => {
        await prisma.$connect();

        await prisma.category.createMany({
            data: [
                { id: categoryId, name: "Keyboards", slug: `keyboards-${suffix}` },
                { id: secondCategoryId, name: "Accessories", slug: `accessories-${suffix}` },
                { id: thirdCategoryId, name: "Displays", slug: `displays-${suffix}` },
            ],
        });

        const register = await request(app)
            .post("/auth/register")
            .send({
                email,
                password,
            });

        expect(register.status).toBe(201);

        await prisma.user.update({
            where: { email },
            data: { role: "ADMIN" },
        });

        const login = await request(app)
            .post("/auth/login")
            .send({
                email,
                password,
            });

        expect(login.status).toBe(200);

        accessToken = login.body.data.accessToken as string;
    });

    afterAll(async () => {
        try {
            if (createdProductIds.length) {
                await prisma.product.deleteMany({
                    where: {
                        id: {
                            in: createdProductIds,
                        },
                    },
                });
            }

            if (extraUserEmails.length) {
                await prisma.user.deleteMany({
                    where: {
                        email: {
                            in: extraUserEmails,
                        },
                    },
                });
            }

            await prisma.user.deleteMany({
                where: { email },
            });

            await prisma.category.deleteMany({
                where: { id: { in: [categoryId, secondCategoryId, thirdCategoryId] } },
            });
        } finally {
            await prisma.$disconnect();
        }
    });

    // Authentication and authorization

    it("requires authentication for product mutations", async () => {
        const response = await request(app)
            .post("/products")
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects regular users from product mutations", async () => {
        const user = await createAuthenticatedUser("USER");

        const response = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${user.accessToken}`)
            .send({});

        expect(response.status).toBe(403);
        expect(response.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects regular users from updating products without changing product data", async () => {
        const user = await createAuthenticatedUser("USER");

        const created = await createProduct();

        expect(created.status).toBe(201);

        const productId = created.body.data.id as string;

        const productBefore = await prisma.product.findUnique({
            where: { id: productId },
            select: {
                name: true,
                slug: true,
                description: true,
                price: true,
                stock: true,
                status: true,
                isActive: true,
                categoryId: true,
            },
        });

        expect(productBefore).not.toBeNull();

        const response = await request(app)
            .patch(`/products/${productId}`)
            .set("Authorization", `Bearer ${user.accessToken}`)
            .send({
                name: "Unauthorized Product Update",
                description: "This update must not be applied",
                price: "9999999",
                stock: 0,
                isActive: false,
            });

        expect(response.status).toBe(403);
        expect(response.body.error.code).toBe("FORBIDDEN");

        const productAfter = await prisma.product.findUnique({
            where: { id: productId },
            select: {
                name: true,
                slug: true,
                description: true,
                price: true,
                stock: true,
                status: true,
                isActive: true,
                categoryId: true,
            },
        });

        expect(productAfter).toEqual(productBefore);
    });

    it("rejects regular users from deleting products without deleting the product", async () => {
        const user = await createAuthenticatedUser("USER");

        const created = await createProduct();

        expect(created.status).toBe(201);

        const productId = created.body.data.id as string;

        const productBefore = await prisma.product.findUnique({
            where: { id: productId },
        });

        expect(productBefore).not.toBeNull();

        const response = await request(app)
            .delete(`/products/${productId}`)
            .set("Authorization", `Bearer ${user.accessToken}`);

        expect(response.status).toBe(403);
        expect(response.body.error.code).toBe("FORBIDDEN");

        const productAfter = await prisma.product.findUnique({
            where: { id: productId },
        });

        expect(productAfter).not.toBeNull();
        expect(productAfter).toEqual(productBefore);
    });

    it("rejects inactive administrators", async () => {
        const admin = await createAuthenticatedUser("ADMIN");

        await prisma.user.update({
            where: { email: admin.email },
            data: { isActive: false },
        });

        const response = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${admin.accessToken}`)
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects deleted administrators", async () => {
        const admin = await createAuthenticatedUser("ADMIN");

        await prisma.user.delete({
            where: { email: admin.email },
        });

        const response = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${admin.accessToken}`)
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("uses the current database role instead of the role at login time", async () => {
        const admin = await createAuthenticatedUser("ADMIN");

        await prisma.user.update({
            where: { email: admin.email },
            data: { role: "USER" },
        });

        const response = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${admin.accessToken}`)
            .send({});

        expect(response.status).toBe(403);
        expect(response.body.error.code).toBe("FORBIDDEN");
    });

    it("allows only active administrators to list all products with optional filters and pagination", async () => {
        const regularUser = await createAuthenticatedUser("USER");
        const unauthenticated = await request(app).get("/admin/products");
        expect(unauthenticated.status).toBe(401);

        const forbidden = await request(app)
            .get("/admin/products")
            .set("Authorization", `Bearer ${regularUser.accessToken}`);
        expect(forbidden.status).toBe(403);
        expect(forbidden.body.error.code).toBe("FORBIDDEN");

        const unique = `admin-list-${randomUUID().slice(0, 8)}`;
        const draft = await createProduct({ name: `${unique} draft`, slug: `${unique}-draft`, price: "300", status: "DRAFT", isActive: true });
        const inactive = await createProduct({ name: `${unique} inactive`, slug: `${unique}-inactive`, price: "100", status: "PUBLISHED", isActive: false });
        const published = await createProduct({ name: `${unique} published`, slug: `${unique}-published`, price: "200", status: "PUBLISHED", isActive: true });

        const all = await request(app)
            .get("/admin/products")
            .set("Authorization", `Bearer ${accessToken}`)
            .query({ search: unique, categoryId, sort: "price_asc", page: 1, limit: 2 });
        expect(all.status).toBe(200);
        expect(all.body.data.map((product: { id: string }) => product.id)).toEqual([inactive.body.data.id, published.body.data.id]);
        expect(all.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

        const drafts = await request(app)
            .get("/admin/products")
            .set("Authorization", `Bearer ${accessToken}`)
            .query({ search: unique, status: "DRAFT" });
        expect(drafts.status).toBe(200);
        expect(drafts.body.data.map((product: { id: string }) => product.id)).toEqual([draft.body.data.id]);

        const inactiveOnly = await request(app)
            .get("/admin/products")
            .set("Authorization", `Bearer ${accessToken}`)
            .query({ search: unique, isActive: "false" });
        expect(inactiveOnly.status).toBe(200);
        expect(inactiveOnly.body.data.map((product: { id: string }) => product.id)).toEqual([inactive.body.data.id]);

        const publicList = await request(app)
            .get("/products")
            .query({ search: unique, categoryId });
        expect(publicList.status).toBe(200);
        expect(publicList.body.data.map((product: { id: string }) => product.id)).toEqual([published.body.data.id]);

        const invalidBoolean = await request(app)
            .get("/admin/products")
            .set("Authorization", `Bearer ${accessToken}`)
            .query({ isActive: "yes" });
        expect(invalidBoolean.status).toBe(400);
        expect(invalidBoolean.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("filters by multiple categories and inclusive price bounds before sorting and pagination", async () => {
        const unique = `advanced-filter-${randomUUID().slice(0, 10)}`;
        const a100 = await createProduct({ name: `${unique} A100`, slug: `${unique}-a100`, price: "100", categoryId });
        const b200 = await createProduct({ name: `${unique} B200`, slug: `${unique}-b200`, price: "200", categoryId: secondCategoryId });
        const c300 = await createProduct({ name: `${unique} C300`, slug: `${unique}-c300`, price: "300", categoryId: thirdCategoryId });
        const b150 = await createProduct({ name: `${unique} B150`, slug: `${unique}-b150`, price: "150", categoryId: secondCategoryId });
        const ids = {
            a100: a100.body.data.id as string,
            b200: b200.body.data.id as string,
            c300: c300.body.data.id as string,
            b150: b150.body.data.id as string,
        };

        const twoCategories = await request(app)
            .get("/products")
            .query({ search: unique, categoryIds: [categoryId, secondCategoryId] });
        expect(twoCategories.status).toBe(200);
        expect(twoCategories.body.data.map((product: { id: string }) => product.id).sort()).toEqual([ids.a100, ids.b200, ids.b150].sort());
        expect(new Set(twoCategories.body.data.map((product: { id: string }) => product.id)).size).toBe(3);

        const threeCategoriesWithDuplicate = await request(app)
            .get("/products")
            .query({ search: unique, categoryIds: [categoryId, secondCategoryId, thirdCategoryId, categoryId] });
        expect(threeCategoriesWithDuplicate.status).toBe(200);
        expect(threeCategoriesWithDuplicate.body.data).toHaveLength(4);
        expect(new Set(threeCategoriesWithDuplicate.body.data.map((product: { id: string }) => product.id)).size).toBe(4);

        const minimumOnly = await request(app).get("/products").query({ search: unique, minPrice: "200" });
        expect(minimumOnly.body.data.map((product: { id: string }) => product.id).sort()).toEqual([ids.b200, ids.c300].sort());

        const maximumOnly = await request(app).get("/products").query({ search: unique, maxPrice: "150" });
        expect(maximumOnly.body.data.map((product: { id: string }) => product.id).sort()).toEqual([ids.a100, ids.b150].sort());

        const combined = await request(app).get("/products").query({
            search: unique,
            categoryIds: [categoryId, secondCategoryId, thirdCategoryId],
            minPrice: "150",
            maxPrice: "300",
        });
        expect(combined.body.data.map((product: { id: string }) => product.id).sort()).toEqual([ids.b200, ids.c300, ids.b150].sort());

        const withPriceBounds = await request(app).get("/products").query({
            search: unique,
            categoryIds: [categoryId, secondCategoryId, thirdCategoryId],
            minPrice: "150",
            maxPrice: "200",
            includePriceBounds: true,
        });
        expect(withPriceBounds.body.priceBounds).toEqual({ minPrice: "100", maxPrice: "300" });

        const pagedQuery = { search: unique, categoryIds: [categoryId, secondCategoryId], minPrice: "100", maxPrice: "200", sort: "price_asc", limit: 2 };
        const pageOne = await request(app).get("/products").query({ ...pagedQuery, page: 1 });
        const pageTwo = await request(app).get("/products").query({ ...pagedQuery, page: 2 });
        expect(pageOne.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
        expect(pageTwo.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
        expect([...pageOne.body.data, ...pageTwo.body.data].map((product: { id: string }) => product.id)).toEqual([ids.a100, ids.b150, ids.b200]);

        const ascending = await request(app).get("/products").query({ search: unique, sort: "price_asc" });
        const descending = await request(app).get("/products").query({ search: unique, sort: "price_desc" });
        const newest = await request(app).get("/products").query({ search: unique, sort: "newest" });
        expect(ascending.body.data.map((product: { price: string }) => Number(product.price))).toEqual([100, 150, 200, 300]);
        expect(descending.body.data.map((product: { price: string }) => Number(product.price))).toEqual([300, 200, 150, 100]);
        const newestDates = newest.body.data.map((product: { createdAt: string }) => Date.parse(product.createdAt));
        expect(newestDates).toEqual([...newestDates].sort((first, second) => second - first));

        const invalidCategory = await request(app).get("/products").query({ categoryIds: ["not-a-uuid"] });
        expect(invalidCategory.status).toBe(400);
        const invalidRange = await request(app).get("/products").query({ minPrice: "201", maxPrice: "200" });
        expect(invalidRange.status).toBe(400);
    });

    it("makes products public only while they are published and active", async () => {
        const created = await createProduct({ status: "DRAFT" });
        expect(created.status).toBe(201);
        const id = created.body.data.id as string;

        expect((await request(app).get(`/products/${id}`)).status).toBe(404);
        const published = await request(app)
            .patch(`/products/${id}`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ status: "PUBLISHED" });
        expect(published.status).toBe(200);
        expect((await request(app).get(`/products/${id}`)).status).toBe(200);

        const drafted = await request(app)
            .patch(`/products/${id}`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ status: "DRAFT" });
        expect(drafted.status).toBe(200);
        expect((await request(app).get(`/products/${id}`)).status).toBe(404);

        const republished = await request(app)
            .patch(`/products/${id}`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ status: "PUBLISHED", isActive: false });
        expect(republished.status).toBe(200);
        expect((await request(app).get(`/products/${id}`)).status).toBe(404);
    });

    it("looks up published active products by slug while preserving the ID endpoint", async () => {
        const created = await createProduct({ slug: `slug-lookup-${randomUUID()}` });
        expect(created.status).toBe(201);
        const { id, slug } = created.body.data as { id: string; slug: string };

        const bySlug = await request(app).get(`/products/slug/${encodeURIComponent(slug)}`);
        expect(bySlug.status).toBe(200);
        expect(bySlug.body).toEqual({ data: created.body.data });

        const byId = await request(app).get(`/products/${id}`);
        expect(byId.status).toBe(200);
        expect(byId.body.data.id).toBe(id);

        const missing = await request(app).get("/products/slug/not-a-real-product");
        expect(missing.status).toBe(404);
        expect(missing.body.error.code).toBe("PRODUCT_NOT_FOUND");

        const draft = await createProduct({ slug: `slug-draft-${randomUUID()}`, status: "DRAFT" });
        const inactive = await createProduct({ slug: `slug-inactive-${randomUUID()}`, isActive: false });
        expect((await request(app).get(`/products/slug/${draft.body.data.slug}`)).status).toBe(404);
        expect((await request(app).get(`/products/slug/${inactive.body.data.slug}`)).status).toBe(404);
    });

    // Product validation

    it("validates create payload", async () => {
        const response = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                name: "",
                slug: "Invalid Slug",
                price: -1,
                stock: -2,
                categoryId: "bad-id",
            });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    // Product CRUD

    it("creates, retrieves, lists, updates and deletes a product", async () => {
        const created = await createProduct();

        expect(created.status).toBe(201);

        expect(created.body.data).toMatchObject({
            name: "Mechanical Keyboard",
            slug: expect.stringMatching(/^mechanical-keyboard-/),
            price: "1250000",
            stock: 10,
            status: "PUBLISHED",
            isActive: true,
            categoryId,
        });

        const id = created.body.data.id as string;

        const fetched = await request(app)
            .get(`/products/${id}`);

        expect(fetched.status).toBe(200);
        expect(fetched.body.data.id).toBe(id);

        const listed = await request(app)
            .get("/products")
            .query({
                search: "Mechanical",
                categoryId,
                page: 1,
                limit: 5,
            });

        expect(listed.status).toBe(200);

        expect(
            listed.body.data.some(
                (item: { id: string }) => item.id === id,
            ),
        ).toBe(true);

        expect(listed.body.meta).toMatchObject({
            page: 1,
            limit: 5,
        });

        const updated = await request(app)
            .patch(`/products/${id}`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                name: "Updated Keyboard",
                stock: 4,
                isActive: false,
            });

        expect(updated.status).toBe(200);

        expect(updated.body.data).toMatchObject({
            name: "Updated Keyboard",
            stock: 4,
            isActive: false,
        });

        const deleted = await request(app)
            .delete(`/products/${id}`)
            .set("Authorization", `Bearer ${accessToken}`);

        expect(deleted.status).toBe(200);

        expect(deleted.body.data).toMatchObject({
            id,
            deleted: true,
            imageIds: [],
        });

        createdProductIds.splice(
            createdProductIds.indexOf(id),
            1,
        );

        const missing = await request(app)
            .get(`/products/${id}`);

        expect(missing.status).toBe(404);
        expect(missing.body.error.code).toBe("PRODUCT_NOT_FOUND");
    });

    it("rejects duplicate slugs", async () => {
        const slug = `duplicate-${randomUUID()}`;

        const first = await createProduct({ slug });

        expect(first.status).toBe(201);

        const second = await createProduct({ slug });

        expect(second.status).toBe(409);
        expect(second.body.error.code).toBe("SLUG_ALREADY_EXISTS");
    });

    it("does not expose draft or inactive products in the public listing by default", async () => {
        const draft = await createProduct({
            status: "DRAFT",
        });

        expect(draft.status).toBe(201);

        const inactive = await createProduct({
            isActive: false,
        });

        expect(inactive.status).toBe(201);

        const response = await request(app)
            .get("/products");

        expect(response.status).toBe(200);

        const ids = response.body.data.map(
            (item: { id: string }) => item.id,
        );

        expect(ids).not.toContain(draft.body.data.id);
        expect(ids).not.toContain(inactive.body.data.id);

        const hiddenDraft = await request(app)
            .get(`/products/${draft.body.data.id}`);

        const hiddenInactive = await request(app)
            .get(`/products/${inactive.body.data.id}`);

        expect(hiddenDraft.status).toBe(404);
        expect(hiddenInactive.status).toBe(404);
    });

    it("returns 404 for an unknown product update and category", async () => {
        const update = await request(app)
            .patch(`/products/${randomUUID()}`)
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                name: "Missing",
            });

        expect(update.status).toBe(404);
        expect(update.body.error.code).toBe("PRODUCT_NOT_FOUND");

        const invalidCategory = await createProduct({
            categoryId: randomUUID(),
        });

        expect(invalidCategory.status).toBe(404);
        expect(invalidCategory.body.error.code).toBe("CATEGORY_NOT_FOUND");
    });
});