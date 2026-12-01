import { approximatePositionFromHeaders } from "./approximate-position.js";

export function positionResponse(request: Request): Response {
  const position = approximatePositionFromHeaders(request.headers);
  return new Response(JSON.stringify(position ?? {}), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
