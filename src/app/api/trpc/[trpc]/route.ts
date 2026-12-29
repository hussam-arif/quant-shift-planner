import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, createContext } from "@/server/router";

// The address where the pages send their questions: /api/trpc/...
const handler = (request: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext,
    onError: ({ path, error }) => console.error(`tRPC ${path}:`, error.message),
  });

export { handler as GET, handler as POST };
