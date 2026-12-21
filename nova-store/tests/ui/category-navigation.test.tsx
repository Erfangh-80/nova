import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CategoryNavigation } from "@/components/layout/category-navigation";
import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];
const root: Category = {
    id: "root-id",
    name: "خانه و آشپزخانه",
    slug: "home-kitchen",
    description: null,
    parentId: null,
    createdAt: "2026-12-16T10:00:00.000Z",
    updatedAt: "2026-12-16T10:00:00.000Z",
};
const child: Category = {
    ...root,
    id: "child-id",
    name: "لوازم پخت‌وپز",
    slug: "cookware",
    parentId: root.id,
};
const grandchild: Category = {
    ...child,
    id: "grandchild-id",
    name: "کتری و قوری",
    slug: "kettles",
    parentId: child.id,
};
const standalone: Category = {
    ...root,
    id: "standalone-id",
    name: "لوازم شخصی",
    slug: "personal-care",
};
const unparented: Category = {
    ...root,
    id: "orphan-id",
    name: "دستهٔ بدون والد",
    slug: "unparented",
    parentId: "missing-category-id",
};

describe("category navigation hierarchy", () => {
    it("renders API parent, child, and deeper child links in desktop and expandable mobile menus", () => {
        const markup = renderToStaticMarkup(
            <CategoryNavigation categories={[root, child, grandchild, standalone, unparented]} />,
        );
        expect(markup).toContain("category-mega");
        expect(markup).toContain("category-mobile");
        expect(markup).toContain("<details");
        expect(markup).toContain(`href="/products?categoryId=${root.id}"`);
        expect(markup).toContain(`href="/products?categoryId=${child.id}"`);
        expect(markup).toContain(`href="/products?categoryId=${grandchild.id}"`);
        expect(markup).toContain(`href="/products?categoryId=${unparented.id}"`);
        expect(markup).toContain(`href="/products?categoryId=${standalone.id}"`);
        expect(markup).toContain("مشاهدهٔ محصولات این دسته");
    });

    it("provides a useful all-products link when the category API returns no categories", () => {
        const markup = renderToStaticMarkup(<CategoryNavigation categories={[]} />);
        expect(markup).toContain('href="/products"');
        expect(markup).toContain("همهٔ محصولات");
        expect(markup).not.toContain("category-mega__panel");
    });
});
