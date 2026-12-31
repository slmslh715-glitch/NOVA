type ApiHandler<Ctx> = (request: Request, ctx: Ctx) => Promise<Response>;

/** Wraps a route handler so unexpected failures return JSON instead of leaking an internal error page. */
export function apiRoute<Ctx = unknown>(handler: ApiHandler<Ctx>): ApiHandler<Ctx> {
  return async (request, ctx) => {
    try {
      return await handler(request, ctx);
    } catch (error) {
      console.error("API route failed:", error);
      return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}
