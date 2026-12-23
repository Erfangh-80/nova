import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const POST = withBffHandler(async (request) => {
    const path = `/users/me/email-verification`;
    return proxyAuthenticated(request, path, "POST");
});
