import Link from "next/link";
import { ArrowDown, ArrowLeft, Layers3 } from "lucide-react";

import type { ApiSchemas } from "@/lib/api/types";

type Category = ApiSchemas["Category"];

function productHref(category: Category) {
    return `/products?categoryId=${encodeURIComponent(category.id)}`;
}

function arrangeCategories(categories: Category[]) {
    const roots = categories.filter((category) => category.parentId === null);
    const childrenByParent = new Map<string, Category[]>();

    for (const category of categories) {
        if (category.parentId === null) continue;
        const children = childrenByParent.get(category.parentId) ?? [];
        children.push(category);
        childrenByParent.set(category.parentId, children);
    }

    const reachable = new Set<string>();
    const visit = (category: Category, ancestors: Set<string>) => {
        if (ancestors.has(category.id) || reachable.has(category.id)) return;
        reachable.add(category.id);
        const nextAncestors = new Set(ancestors).add(category.id);
        for (const child of childrenByParent.get(category.id) ?? []) visit(child, nextAncestors);
    };
    roots.forEach((root) => visit(root, new Set()));

    const unreachable = categories.filter((category) => !reachable.has(category.id));
    const unreachableIds = new Set(unreachable.map((category) => category.id));
    const orphanedRoots = unreachable.filter((category) =>
        category.parentId === null || !unreachableIds.has(category.parentId),
    );

    return {
        roots,
        childrenByParent,
        orphaned: orphanedRoots.length > 0 ? orphanedRoots : unreachable.slice(0, 1),
    };
}

function CategoryLink({ category, nested = false }: { category: Category; nested?: boolean }) {
    return (
        <Link
            href={productHref(category)}
            className={`category-menu-link flex min-h-9 items-center justify-between gap-2 rounded-lg text-sm transition-colors hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 ${nested ? "px-3 text-muted-foreground" : "px-3 font-semibold"}`}
        >
            <span className="line-clamp-2">{category.name}</span>
            <ArrowLeft aria-hidden="true" className="size-3.5 shrink-0 opacity-50" />
        </Link>
    );
}

function CategoryBranch({
    category,
    childrenByParent,
    depth = 0,
    ancestors = new Set<string>(),
}: {
    category: Category;
    childrenByParent: Map<string, Category[]>;
    depth?: number;
    ancestors?: Set<string>;
}) {
    const children = childrenByParent.get(category.id) ?? [];
    const nextAncestors = new Set(ancestors).add(category.id);
    const safeChildren = children.filter((child) => !nextAncestors.has(child.id));

    return (
        <li>
            <CategoryLink category={category} nested={depth > 0} />
            {safeChildren.length > 0 ? (
                <ul className="my-1 space-y-1 border-r border-border pr-2">
                    {safeChildren.map((child) => (
                        <CategoryBranch
                            key={child.id}
                            category={child}
                            childrenByParent={childrenByParent}
                            depth={depth + 1}
                            ancestors={nextAncestors}
                        />
                    ))}
                </ul>
            ) : null}
        </li>
    );
}

export function CategoryNavigation({ categories, hasError = false }: { categories: Category[]; hasError?: boolean }) {
    const { roots, childrenByParent, orphaned } = arrangeCategories(categories);

    if (categories.length === 0) {
        return <div className="flex items-center gap-2"><Link href="/products" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-primary">همهٔ محصولات</Link>{hasError ? <span role="status" className="text-xs text-rose-600">دسته‌بندی‌ها دریافت نشدند.</span> : null}</div>;
    }

    return (
        <>
            <details className="category-mega group relative hidden shrink-0 md:block">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                    <Layers3 aria-hidden="true" className="size-4" />
                    دسته‌بندی‌ها
                    <ArrowDown aria-hidden="true" className="size-3.5 transition-transform group-open:rotate-180" />
                </summary>
                <div className="category-mega__panel absolute right-0 top-full z-50 hidden max-h-[min(70vh,42rem)] w-[min(86vw,64rem)] max-w-[calc(100vw-2rem)] grid-cols-2 gap-5 overflow-y-auto rounded-2xl border border-border bg-background p-5 group-open:grid group-hover:grid lg:grid-cols-3 lg:gap-7 lg:p-7 xl:grid-cols-4">
                    {roots.map((root) => {
                        const children = childrenByParent.get(root.id) ?? [];
                        return (
                            <section key={root.id} className="min-w-0">
                                <Link href={productHref(root)} className="inline-flex min-h-9 items-center gap-2 text-sm font-bold transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Layers3 aria-hidden="true" className="size-4" />
                                    </span>
                                    <span className="line-clamp-2">{root.name}</span>
                                </Link>
                                {children.length > 0 ? (
                                    <ul className="mt-2 space-y-1 border-r border-border pr-2">
                                        {children.map((child) => (
                                            <CategoryBranch key={child.id} category={child} childrenByParent={childrenByParent} depth={1} />
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 pr-10 text-xs leading-5 text-muted-foreground">مشاهدهٔ محصولات این دسته</p>
                                )}
                            </section>
                        );
                    })}
                    {orphaned.length > 0 ? (
                        <section className="min-w-0">
                            <h3 className="min-h-9 text-sm font-bold">دسته‌های دیگر</h3>
                            <ul className="mt-2 space-y-1 border-r border-border pr-2">
                                {orphaned.map((category) => (
                                    <CategoryBranch key={category.id} category={category} childrenByParent={childrenByParent} depth={1} />
                                ))}
                            </ul>
                        </section>
                    ) : null}
                </div>
            </details>

            <details className="category-mobile group relative shrink-0 md:hidden">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                    <Layers3 aria-hidden="true" className="size-4" />
                    دسته‌بندی‌ها
                    <ArrowDown aria-hidden="true" className="size-3.5 transition-transform group-open:rotate-180" />
                </summary>
                <div className="absolute right-0 top-full z-50 mt-1 max-h-[70vh] min-w-64 overflow-y-auto rounded-2xl border border-border bg-background p-2">
                    {roots.map((root) => {
                        const children = childrenByParent.get(root.id) ?? [];
                        return children.length > 0 ? (
                            <details key={root.id} className="group rounded-lg">
                                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-muted [&::-webkit-details-marker]:hidden">
                                    <span>{root.name}</span>
                                    <ArrowDown aria-hidden="true" className="size-3.5 transition-transform group-open:rotate-180" />
                                </summary>
                                <div className="mb-2 mr-3 border-r border-border pr-2">
                                    <CategoryLink category={root} nested />
                                    <ul className="space-y-1">
                                        {children.map((child) => <CategoryBranch key={child.id} category={child} childrenByParent={childrenByParent} depth={1} />)}
                                    </ul>
                                </div>
                            </details>
                        ) : (
                            <CategoryLink key={root.id} category={root} />
                        );
                    })}
                    {orphaned.length > 0 ? (
                        <ul className="space-y-1 border-r border-border pr-2">
                            {orphaned.map((category) => (
                                <CategoryBranch key={category.id} category={category} childrenByParent={childrenByParent} depth={1} />
                            ))}
                        </ul>
                    ) : null}
                </div>
            </details>
        </>
    );
}
