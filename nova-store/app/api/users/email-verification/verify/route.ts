import { proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const POST = withBffHandler(async (request) => {
    const path = `/users/email-verification/verify`;
    return proxyPublic(request, path, "POST", await readBody(request));
});
