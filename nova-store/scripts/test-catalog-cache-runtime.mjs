import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const categoryId = "11111111-1111-4111-8111-111111111111";
const productIds = [
    "22222222-2222-4222-8222-222222222221",
    "22222222-2222-4222-8222-222222222222",
    "22222222-2222-4222-8222-222222222223",
    "22222222-2222-4222-8222-222222222224",
    "22222222-2222-4222-8222-222222222225",
];
const products = new Map(productIds.map((id, index) => [id, {
    id,
    name: `cache-runtime-product-${index + 1}`,
    slug: id,
    description: "Cache invalidation runtime fixture",
    price: String(1000 + index),
    stock: 5,
    status: "PUBLISHED",
    isActive: true,
    categoryId,
    images: [],
    createdAt: new Date(Date.now() - index * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
}]));
const category = {
    id: categoryId,
    name: "Cache runtime",
    slug: "cache-runtime",
    description: null,
    parentId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

async function readJson(request) {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const api = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://api.test");
    const send = (status, body) => {
        response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        response.end(JSON.stringify(body));
    };

    if (url.pathname === "/categories") {
        return send(200, { data: [category], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } });
    }
    if (url.pathname === `/categories/${categoryId}`) return send(200, { data: category });
    if (url.pathname === "/products" && request.method === "GET") {
        const all = [...products.values()].filter(product => product.status === "PUBLISHED" && product.isActive);
        const page = Number(url.searchParams.get("page") ?? "1");
        const limit = Number(url.searchParams.get("limit") ?? "20");
        const start = (page - 1) * limit;
        return send(200, { data: all.slice(start, start + limit), meta: { page, limit, total: all.length, totalPages: Math.ceil(all.length / limit) } });
    }
    if (url.pathname === "/products" && request.method === "POST") {
        const body = await readJson(request);
        const id = "33333333-3333-4333-8333-333333333333";
        const product = {
            id,
            name: body.name,
            slug: body.slug,
            description: body.description ?? null,
            price: String(body.price),
            stock: body.stock ?? 0,
            status: body.status ?? "DRAFT",
            isActive: body.isActive ?? true,
            categoryId: body.categoryId ?? categoryId,
            images: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        products.set(id, product);
        return send(201, { data: product });
    }
    const productPath = url.pathname.match(/^\/products\/([^/]+)$/);
    if (productPath && request.method === "GET") {
        const product = products.get(productPath[1]);
        return product && product.status === "PUBLISHED" && product.isActive
            ? send(200, { data: product })
            : send(404, { error: { code: "PRODUCT_NOT_FOUND", message: "Not found" } });
    }
    if (productPath && request.method === "PATCH") {
        const product = products.get(productPath[1]);
        if (!product) return send(404, { error: { code: "PRODUCT_NOT_FOUND" } });
        const updated = { ...product, ...await readJson(request), updatedAt: new Date().toISOString() };
        products.set(productPath[1], updated);
        return send(200, { data: updated });
    }
    if (productPath && request.method === "DELETE") {
        const product = products.get(productPath[1]);
        if (!product) return send(404, { error: { code: "PRODUCT_NOT_FOUND" } });
        products.delete(productPath[1]);
        return send(200, { data: { id: productPath[1], deleted: true, imageIds: [] } });
    }
    return send(404, { error: { code: "NOT_FOUND", path: url.pathname } });
});

function listen(server) {
    return new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", () => {
            server.off("error", reject);
            resolve(server.address().port);
        });
    });
}

function makeToken() {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: "runtime-admin", exp: Math.floor(Date.now() / 1000) + 600 })).toString("base64url");
    return `${header}.${payload}.runtime-test-signature`;
}

function mutationHeaders() {
    return {
        Cookie: `nova_access_token=${encodeURIComponent(makeToken())}`,
        Origin: origin,
        "Sec-Fetch-Site": "same-origin",
        "Content-Type": "application/json",
    };
}

function assertIncludes(text, value, message) {
    if (!text.includes(value)) throw new Error(message);
}

function assertExcludes(text, value, message) {
    if (text.includes(value)) throw new Error(message);
}

const apiPort = await listen(api);
const appProbe = createServer();
const appPort = await listen(appProbe);
await new Promise(resolve => appProbe.close(resolve));
const origin = `http://127.0.0.1:${appPort}`;
const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", String(appPort)], {
    cwd: root,
    env: { ...process.env, NOVA_API_URL: `http://127.0.0.1:${apiPort}`, NOVA_APP_ORIGIN: origin, NODE_ENV: "development" },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
});
let nextLogs = "";
next.stdout.on("data", chunk => { nextLogs = `${nextLogs}${chunk}`.slice(-12000); });
next.stderr.on("data", chunk => { nextLogs = `${nextLogs}${chunk}`.slice(-12000); });

async function getPage(pathname) {
    const response = await fetch(`${origin}${pathname}`, { cache: "no-store" });
    return { response, html: await response.text() };
}

try {
    let ready = false;
    for (let attempt = 0; attempt < 180; attempt += 1) {
        if (next.exitCode !== null) throw new Error(`Next.js exited during startup.\n${nextLogs}`);
        try {
            const response = await fetch(origin, { cache: "no-store" });
            if (response.status < 500) {
                await response.arrayBuffer();
                ready = true;
                break;
            }
        } catch {
            // Wait until Next starts listening.
        }
        await delay(500);
    }
    if (!ready) throw new Error(`Next.js did not become ready.\n${nextLogs}`);

    const deletedId = productIds[0];
    const deletedName = products.get(deletedId).name;
    const homepageBefore = await getPage("/");
    assertIncludes(homepageBefore.html, deletedName, "Homepage was not seeded with the runtime product before deletion.");
    const listingBefore = await getPage("/products");
    assertIncludes(listingBefore.html, deletedName, "Product listing was not seeded before deletion.");
    const detailBefore = await getPage(`/products/${deletedId}`);
    assertIncludes(detailBefore.html, deletedName, "Product detail was not seeded before deletion.");

    const createdName = "cache-runtime-created-published";
    const createdId = "33333333-3333-4333-8333-333333333333";
    const createResponse = await fetch(`${origin}/api/products`, {
        method: "POST",
        headers: mutationHeaders(),
        body: JSON.stringify({ name: createdName, slug: "cache-runtime-created-published", price: "5000", stock: 1, status: "PUBLISHED", isActive: true, categoryId }),
    });
    if (createResponse.status !== 201) throw new Error(`Published product create returned ${createResponse.status}: ${await createResponse.text()}`);
    const afterCreate = await getPage("/");
    assertIncludes(afterCreate.html, createdName, "Published, active product was not present after its successful create mutation.");

    const draftResponse = await fetch(`${origin}/api/products/${createdId}`, {
        method: "PATCH",
        headers: mutationHeaders(),
        body: JSON.stringify({ status: "DRAFT" }),
    });
    if (draftResponse.status !== 200) throw new Error(`Published-to-draft update returned ${draftResponse.status}.`);
    const afterDraft = await getPage("/");
    assertExcludes(afterDraft.html, createdName, "Published-to-draft update left the product in the fresh homepage.");
    const hiddenDraftDetail = await getPage(`/products/${createdId}`);
    assertExcludes(hiddenDraftDetail.html, createdName, "Draft product remained visible on its public detail route.");

    const publishResponse = await fetch(`${origin}/api/products/${createdId}`, {
        method: "PATCH",
        headers: mutationHeaders(),
        body: JSON.stringify({ status: "PUBLISHED", isActive: true }),
    });
    if (publishResponse.status !== 200) throw new Error(`Draft-to-published update returned ${publishResponse.status}.`);
    const afterPublish = await getPage("/");
    assertIncludes(afterPublish.html, createdName, "Draft-to-published update did not add the product to the fresh homepage.");

    const deleted = await fetch(`${origin}/api/products/${deletedId}`, {
        method: "DELETE",
        headers: mutationHeaders(),
    });
    if (deleted.status !== 200) throw new Error(`Product delete BFF returned ${deleted.status}: ${await deleted.text()}`);

    const homepageAfter = await getPage("/");
    if (!homepageAfter.response.ok) throw new Error(`Homepage after deletion returned ${homepageAfter.response.status}.`);
    assertExcludes(homepageAfter.html, deletedName, "Fresh homepage request still rendered the deleted product.");
    const listingAfter = await getPage("/products");
    if (!listingAfter.response.ok) throw new Error(`Product listing after deletion returned ${listingAfter.response.status}.`);
    assertExcludes(listingAfter.html, deletedName, "Fresh product-list request still rendered the deleted product.");
    const detailAfter = await getPage(`/products/${deletedId}`);
    if (detailAfter.response.status !== 404) {
        assertExcludes(detailAfter.html, deletedName, "Deleted product detail still rendered the product.");
        if (detailAfter.response.status !== 200) throw new Error(`Deleted product detail returned unexpected status ${detailAfter.response.status}.`);
    }
    assertExcludes(detailAfter.html, deletedName, "Deleted product detail still rendered the product.");

    const notFoundSignals = ["404", "not found", "not-found", "PRODUCT_NOT_FOUND"].filter(signal => detailAfter.html.toLowerCase().includes(signal.toLowerCase()));
    if (detailAfter.response.status === 200 && notFoundSignals.length === 0) throw new Error("Streaming detail response did not include a not-found signal.");
    console.log(`Next.js runtime cache test passed: published create and status transitions updated fresh homepage data; product deletion removed it from fresh homepage/listing and rendered a not-found detail (HTTP ${detailAfter.response.status}, streaming markers: ${notFoundSignals.join(",")}).`);
} catch (error) {
    console.error(error);
    process.exitCode = 1;
} finally {
    try { process.kill(-next.pid, "SIGTERM"); } catch { next.kill("SIGTERM"); }
    await once(next, "exit").catch(() => undefined);
    await new Promise(resolve => api.close(resolve));
}
