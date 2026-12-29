// @vitest-environment happy-dom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const leafletMock = vi.hoisted(() => {
    const state: {
        mapHandlers: Record<string, (event: { latlng: { lat: number; lng: number } }) => void>;
        markerHandlers: Record<string, () => void>;
        markerPosition: { lat: number; lng: number } | null;
        mapRemoved: ReturnType<typeof vi.fn>;
    } = {
        mapHandlers: {},
        markerHandlers: {},
        markerPosition: null,
        mapRemoved: vi.fn(),
    };

    const mapInstance: Record<string, unknown> = {};
    mapInstance.on = vi.fn((event: string, handler: (value: { latlng: { lat: number; lng: number } }) => void) => {
        state.mapHandlers[event] = handler;
        return mapInstance;
    });
    mapInstance.remove = state.mapRemoved;
    mapInstance.setView = vi.fn(() => mapInstance);
    mapInstance.getZoom = vi.fn(() => 5);

    const markerInstance: Record<string, unknown> = {};
    markerInstance.addTo = vi.fn(() => markerInstance);
    markerInstance.setLatLng = vi.fn((position: { lat: number; lng: number } | [number, number]) => {
        state.markerPosition = Array.isArray(position)
            ? { lat: position[0], lng: position[1] }
            : position;
        return markerInstance;
    });
    markerInstance.getLatLng = vi.fn(() => state.markerPosition);
    markerInstance.on = vi.fn((event: string, handler: () => void) => {
        state.markerHandlers[event] = handler;
        return markerInstance;
    });
    markerInstance.remove = vi.fn();

    const tileLayer = {
        addTo: vi.fn(() => tileLayer),
        on: vi.fn(() => tileLayer),
    };

    return {
        state,
        module: {
            default: {
                map: vi.fn(() => mapInstance),
                tileLayer: vi.fn(() => tileLayer),
                divIcon: vi.fn(() => ({})),
                latLng: vi.fn(([lat, lng]: [number, number]) => ({ lat, lng })),
                marker: vi.fn(() => markerInstance),
            },
        },
    };
});

vi.mock("leaflet", () => leafletMock.module);

import { AddressLocationPicker } from "@/features/account/components/addresses/address-location-picker";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
    leafletMock.state.mapHandlers = {};
    leafletMock.state.markerHandlers = {};
    leafletMock.state.markerPosition = null;
    leafletMock.state.mapRemoved.mockClear();
    document.body.innerHTML = "";
});

describe("address location map interaction", () => {
    it("selects a clicked point and reports a dragged marker position", async () => {
        const changes: Array<[number | null, number | null]> = [];
        function Harness() {
            const [latitude, setLatitude] = useState<number | null>(null);
            const [longitude, setLongitude] = useState<number | null>(null);
            return <AddressLocationPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(nextLatitude, nextLongitude) => {
                    changes.push([nextLatitude, nextLongitude]);
                    setLatitude(nextLatitude);
                    setLongitude(nextLongitude);
                }}
            />;
        }

        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(<Harness />);
            await new Promise(resolve => setTimeout(resolve, 0));
        });

        expect(leafletMock.module.default.map).toHaveBeenCalledTimes(1);
        expect(container.textContent).toContain("نقشه با داده‌های OpenStreetMap نمایش داده می‌شود");

        await act(async () => {
            leafletMock.state.mapHandlers.click?.({ latlng: { lat: 35.7, lng: 51.4 } });
        });
        expect(changes.at(-1)).toEqual([35.7, 51.4]);
        expect(leafletMock.state.markerPosition).toEqual({ lat: 35.7, lng: 51.4 });

        await act(async () => {
            leafletMock.state.markerPosition = { lat: 35.71, lng: 51.41 };
            leafletMock.state.markerHandlers.dragend?.();
        });
        expect(changes.at(-1)).toEqual([35.71, 51.41]);
        expect(container.textContent).toContain("پاک کردن موقعیت");

        await act(async () => root.unmount());
        expect(leafletMock.state.mapRemoved).toHaveBeenCalledOnce();
    });
});
