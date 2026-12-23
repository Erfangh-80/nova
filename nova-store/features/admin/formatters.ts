/** API monetary values are decimal strings in the store's existing toman unit; never scale them here. */
export function formatAdminPrice(value: string | number): string {
    const amount = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(amount)) return "—";
    return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(amount)} تومان`;
}
