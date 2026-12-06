import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@hsk/api";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => ({
      // In Cloudflare Workers runtime, wire DB & Better Auth session from env.DB
      db: null,
      user: null,
    }),
  });

export { handler as GET, handler as POST };
