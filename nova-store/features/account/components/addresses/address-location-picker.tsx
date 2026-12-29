"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLng, Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { MapPin, RotateCw, X } from "lucide-react";

const DEFAULT_CENTER: [number, number] = [35.6892, 51.389];
const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

export function AddressLocationPicker({
    latitude,
    longitude,
    onChange,
}: {
    latitude: number | null;
    longitude: number | null;
    onChange: (latitude: number | null, longitude: number | null) => void;
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<LeafletMap | null>(null);
    const markerRef = useRef<LeafletMarker | null>(null);
    const onChangeRef = useRef(onChange);
    const selectedRef = useRef({ latitude, longitude });
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
    const [tileError, setTileError] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        onChangeRef.current = onChange;
        selectedRef.current = { latitude, longitude };
    }, [latitude, longitude, onChange]);

    useEffect(() => {
        let cancelled = false;
        let map: LeafletMap | null = null;
        let resizeObserver: ResizeObserver | null = null;

        async function mountMap() {
            if (!containerRef.current) return;

            try {
                const leafletModule = await import("leaflet");
                const L = leafletModule.default;
                if (cancelled || !containerRef.current) return;

                const initial = selectedRef.current;
                const hasLocation = initial.latitude !== null && initial.longitude !== null;
                const center: [number, number] = hasLocation
                    ? [initial.latitude as number, initial.longitude as number]
                    : DEFAULT_CENTER;

                map = L.map(containerRef.current, {
                    center,
                    zoom: hasLocation ? 15 : 5,
                    zoomControl: true,
                    scrollWheelZoom: false,
                    keyboard: true,
                });
                mapRef.current = map;

                const tiles = L.tileLayer(TILE_URL, {
                    attribution: TILE_ATTRIBUTION,
                    maxZoom: 19,
                }).addTo(map);
                if (typeof ResizeObserver !== "undefined") {
                    resizeObserver = new ResizeObserver(() => map?.invalidateSize());
                    resizeObserver.observe(containerRef.current);
                }
                tiles.on("tileerror", () => setTileError(true));
                tiles.on("tileload", () => setTileError(false));

                const markerIcon = L.divIcon({
                    className: "nova-map-marker",
                    html: '<span class="nova-map-marker__pin" aria-hidden="true"></span>',
                    iconSize: [28, 38],
                    iconAnchor: [14, 38],
                });

                const placeMarker = (point: LatLng) => {
                    if (!map) return;
                    if (!markerRef.current) {
                        markerRef.current = L.marker(point, {
                            draggable: true,
                            keyboard: true,
                            title: "موقعیت انتخاب‌شده؛ برای جابه‌جایی بکشید",
                            alt: "نشانگر موقعیت نشانی",
                            icon: markerIcon,
                        }).addTo(map);
                        markerRef.current.on("dragend", () => {
                            const moved = markerRef.current?.getLatLng();
                            if (moved) {
                                onChangeRef.current(
                                    Number(moved.lat.toFixed(6)),
                                    Number(moved.lng.toFixed(6)),
                                );
                            }
                        });
                    } else {
                        markerRef.current.setLatLng(point);
                    }
                };

                if (hasLocation) {
                    placeMarker(L.latLng(center));
                }

                map.on("click", (event) => {
                    placeMarker(event.latlng);
                    onChangeRef.current(
                        Number(event.latlng.lat.toFixed(6)),
                        Number(event.latlng.lng.toFixed(6)),
                    );
                });

                if (!cancelled) setStatus("ready");
            } catch {
                if (!cancelled) setStatus("error");
            }
        }

        void mountMap();

        return () => {
            cancelled = true;
            resizeObserver?.disconnect();
            map?.remove();
            if (mapRef.current === map) mapRef.current = null;
            markerRef.current = null;
        };
    }, [retry]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (latitude === null || longitude === null) {
            markerRef.current?.remove();
            markerRef.current = null;
            return;
        }

        const point = [latitude, longitude] as [number, number];
        if (markerRef.current) {
            markerRef.current.setLatLng(point);
            map.setView(point, Math.max(map.getZoom(), 15));
        } else {
            void import("leaflet").then(({ default: L }) => {
                if (mapRef.current !== map || markerRef.current) return;
                const icon = L.divIcon({
                    className: "nova-map-marker",
                    html: '<span class="nova-map-marker__pin" aria-hidden="true"></span>',
                    iconSize: [28, 38],
                    iconAnchor: [14, 38],
                });
                const marker = L.marker(point, {
                    draggable: true,
                    keyboard: true,
                    title: "موقعیت انتخاب‌شده؛ برای جابه‌جایی بکشید",
                    alt: "نشانگر موقعیت نشانی",
                    icon,
                }).addTo(map);
                marker.on("dragend", () => {
                    const moved = marker.getLatLng();
                    onChangeRef.current(Number(moved.lat.toFixed(6)), Number(moved.lng.toFixed(6)));
                });
                markerRef.current = marker;
                map.setView(point, Math.max(map.getZoom(), 15));
            }).catch(() => setStatus("error"));
        }
    }, [latitude, longitude]);

    function clearLocation() {
        onChangeRef.current(null, null);
    }

    function retryMap() {
        setTileError(false);
        setStatus("loading");
        setRetry(value => value + 1);
    }

    const selected = latitude !== null && longitude !== null;
    const coordinateText = selected
        ? `${latitude.toLocaleString("fa-IR", { maximumFractionDigits: 6 })}، ${longitude.toLocaleString("fa-IR", { maximumFractionDigits: 6 })}`
        : "هنوز نقطه‌ای روی نقشه انتخاب نشده است.";

    return (
        <section className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-white/10 sm:p-5" aria-labelledby="address-map-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h4 id="address-map-heading" className="flex items-center gap-2 text-sm font-bold">
                        <MapPin aria-hidden="true" className="size-4 text-rose-500" />
                        موقعیت روی نقشه <span className="font-normal text-slate-500">(اختیاری)</span>
                    </h4>
                    <p className="mt-1 text-xs leading-5 text-slate-500">برای ثبت موقعیت روی نقشه کلیک کنید؛ نشانگر را هم می‌توانید بکشید. وارد کردن نشانی نوشتاری همچنان امکان‌پذیر است.</p>
                </div>
                {selected && (
                    <button type="button" onClick={clearLocation} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
                        <X aria-hidden="true" className="size-3.5" />
                        پاک کردن موقعیت
                    </button>
                )}
            </div>

            {status === "error" ? (
                <div className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-center dark:border-rose-400/20 dark:bg-rose-500/5">
                    <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">نقشه بارگذاری نشد. همچنان می‌توانید نشانی را به‌صورت نوشتاری ثبت کنید.</p>
                    <button type="button" onClick={retryMap} className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-rose-700 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:text-rose-300">
                        <RotateCw aria-hidden="true" className="size-3.5" />
                        تلاش دوباره
                    </button>
                </div>
            ) : (
                <>
                    <div className="relative">
                        <div
                            ref={containerRef}
                            role="region"
                            aria-label="نقشهٔ انتخاب موقعیت نشانی؛ برای انتخاب نقطه کلیک کنید"
                            tabIndex={0}
                            className="h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:h-72 dark:border-white/10 dark:bg-slate-800"
                        />
                        {status === "loading" && <p role="status" className="absolute inset-x-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-center text-xs text-slate-600 shadow-sm dark:bg-[#171923]/95 dark:text-slate-300">در حال بارگذاری نقشه...</p>}
                    </div>
                    {tileError && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">برخی کاشی‌های نقشه بارگذاری نشدند؛ برای انتخاب نقطه دوباره تلاش کنید یا نشانی را دستی وارد کنید.</p>}
                </>
            )}
            <p className="text-xs text-slate-500" aria-live="polite">{coordinateText}</p>
            <p className="text-[11px] text-slate-400">نقشه با داده‌های OpenStreetMap نمایش داده می‌شود.</p>
        </section>
    );
}
