import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  response: Response,
  request?: Request,
): Promise<Response> {
  if (response.status < 500) return response;

  if (request?.signal?.aborted) {
    return new Response(null, { status: 499 });
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  // If this was a HEAD request whose stream was stripped by TanStack Start,
  // return a clean 200 response without logging a catastrophic SSR failure.
  if (request?.method === "HEAD") {
    const origin = request.headers.get("origin");
    const headers: Record<string, string> = {
      "content-type": "text/html; charset=utf-8",
    };
    if (origin) {
      headers["access-control-allow-origin"] = origin;
      headers["access-control-allow-credentials"] = "true";
    }
    return new Response(null, {
      status: 200,
      headers,
    });
  }

  const captured = consumeLastCapturedError();
  const reqDesc = request ? `${request.method} ${request.url}` : "request";
  console.error(
    `[SSR 500 on ${reqDesc}]:`,
    captured ?? new Error(`h3 swallowed SSR error: ${body}`),
  );
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    // Handle OPTIONS requests (e.g. CORS preflight) directly
    if (request.method === "OPTIONS") {
      const origin = request.headers.get("origin") || "*";
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-methods": "GET, HEAD, POST, OPTIONS",
          "access-control-allow-headers": "*",
          "access-control-allow-credentials": "true",
          "access-control-max-age": "86400",
        },
      });
    }

    // Handle HEAD requests (e.g. connectivity checks / pings) directly
    // This avoids full React SSR stream rendering that h3 cancels and swallows into 500
    if (request.method === "HEAD") {
      const origin = request.headers.get("origin");
      const headers: Record<string, string> = {
        "content-type": "text/html; charset=utf-8",
      };
      if (origin) {
        headers["access-control-allow-origin"] = origin;
        headers["access-control-allow-credentials"] = "true";
      }
      return new Response(null, {
        status: 200,
        headers,
      });
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response, request);
    } catch (error) {
      if (
        (error as any)?.message === "aborted" ||
        (error as any)?.name === "AbortError" ||
        request.signal.aborted
      ) {
        return new Response(null, { status: 499 });
      }
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
