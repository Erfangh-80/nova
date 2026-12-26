const MAX_RETRIES = 8;
const BASE_DELAY_MS = 25;
const MAX_DELAY_MS = 1_000;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isWriteConflict(error: unknown, seen = new Set<object>()): boolean {
    if (!isRecord(error) || seen.has(error)) {
        return false;
    }

    seen.add(error);

    if (
        error.code === "P2034" ||
        error.code === "40001" ||
        error.code === "40P01" ||
        error.originalCode === "40001" ||
        error.originalCode === "40P01" ||
        error.sqlState === "40001" ||
        error.sqlState === "40P01" ||
        error.kind === "TransactionWriteConflict"
    ) {
        return true;
    }

    return isWriteConflict(error.cause, seen);
}

function retryDelay(attempt: number): number {
    const exponentialDelay = Math.min(
        MAX_DELAY_MS,
        BASE_DELAY_MS * 2 ** attempt,
    );

    // Equal jitter spreads concurrent retries while retaining a meaningful
    // backoff even when Math.random() returns its lower bound.
    return Math.floor(
        exponentialDelay / 2 + Math.random() * (exponentialDelay / 2),
    );
}

export async function withSerializableRetry<T>(
    operation: () => Promise<T>,
): Promise<T> {
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await operation();
        } catch (error) {
            if (!isWriteConflict(error) || attempt >= MAX_RETRIES) {
                throw error;
            }

            await new Promise<void>((resolve) => {
                setTimeout(resolve, retryDelay(attempt));
            });
        }
    }
}
