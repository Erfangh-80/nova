import { afterEach, describe, expect, it, vi } from "vitest";

import { withSerializableRetry } from "../../../../../src/shared/infrastructure/persistence/with-serializable-retry.js";

describe("withSerializableRetry", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("retries Prisma P2034 conflicts and resolves after a later attempt", async () => {
        vi.useFakeTimers();

        const operation = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce({ code: "P2034" })
            .mockRejectedValueOnce(
                new Error("transaction conflict", {
                    cause: { code: "P2034" },
                }),
            )
            .mockResolvedValue("committed");

        const result = withSerializableRetry(operation);

        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("committed");
        expect(operation).toHaveBeenCalledTimes(3);
    });

    it("retries PostgreSQL transaction write conflicts from the Prisma driver adapter", async () => {
        vi.useFakeTimers();

        const conflict = Object.assign(
            new Error("TransactionWriteConflict"),
            {
                name: "DriverAdapterError",
                cause: {
                    kind: "TransactionWriteConflict",
                    originalCode: "40001",
                    originalMessage:
                        "could not serialize access due to read/write dependencies",
                },
            },
        );
        const operation = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(conflict)
            .mockResolvedValue("committed");

        const result = withSerializableRetry(operation);

        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("committed");
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it("does not retry errors other than transaction conflicts", async () => {
        const error = Object.assign(new Error("unique constraint"), {
            code: "P2002",
        });
        const operation = vi.fn<() => Promise<never>>().mockRejectedValue(error);

        await expect(withSerializableRetry(operation)).rejects.toBe(error);
        expect(operation).toHaveBeenCalledTimes(1);
    });

    it("rethrows the final P2034 after the configured retry budget", async () => {
        vi.useFakeTimers();

        const error = Object.assign(new Error("persistent write conflict"), {
            code: "P2034",
        });
        const operation = vi
            .fn<() => Promise<never>>()
            .mockRejectedValue(error);
        const result = withSerializableRetry(operation);
        const rejection = expect(result).rejects.toBe(error);

        await vi.runAllTimersAsync();

        await rejection;
        expect(operation).toHaveBeenCalledTimes(9);
    });
});
