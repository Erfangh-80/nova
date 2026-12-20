import { redirect } from "next/navigation";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function SearchPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    const params = await searchParams;
    const rawSearch = params.search ?? params.q;
    const search = Array.isArray(rawSearch) ? rawSearch[0] : rawSearch;
    const query = new URLSearchParams();

    if (search?.trim()) {
        query.set("search", search.trim());
    }

    redirect(query.size ? `/products?${query.toString()}` : "/products");
}
