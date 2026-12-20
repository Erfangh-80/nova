export default function StoreLoading() {
    return (
        <div
            role="status"
            aria-label="در حال بارگذاری فروشگاه"
            className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 lg:px-8"
        >
            <span className="sr-only">در حال بارگذاری اطلاعات فروشگاه…</span>
            <div className="h-64 animate-pulse rounded-3xl bg-muted sm:h-80" />
            <div className="flex gap-3 overflow-hidden" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                    <div
                        key={index}
                        className="h-28 min-w-[108px] flex-1 animate-pulse rounded-xl bg-muted sm:h-32"
                    />
                ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2" aria-hidden="true">
                <div className="h-44 animate-pulse rounded-2xl bg-muted" />
                <div className="h-44 animate-pulse rounded-2xl bg-muted" />
            </div>
            <div className="space-y-4" aria-hidden="true">
                <div className="h-8 w-56 animate-pulse rounded bg-muted" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Array.from({ length: 4 }, (_, index) => (
                        <div key={index} className="h-72 animate-pulse rounded-2xl bg-muted" />
                    ))}
                </div>
            </div>
        </div>
    );
}
