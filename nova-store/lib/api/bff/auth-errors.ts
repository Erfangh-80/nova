import "server-only";

export class BffAuthError extends Error {
    readonly status = 401;
    readonly code: string;

    constructor(code: string, message: string) {
        super(message);
        this.name = "BffAuthError";
        this.code = code;
    }
}

export class UnauthenticatedError extends BffAuthError {
    constructor() {
        super("UNAUTHORIZED", "Authentication is required.");
        this.name = "UnauthenticatedError";
    }
}

export class SessionExpiredError extends BffAuthError {
    constructor() {
        super(
            "SESSION_EXPIRED",
            "Your session has ended. Please sign in again.",
        );
        this.name = "SessionExpiredError";
    }
}
