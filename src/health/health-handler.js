/**
 * Handles GET /api/health.
 *
 * @param {Request} request The incoming request.
 * @returns {Response} 200 with a status body, or 405 for any method other than GET.
 * @throws {TypeError} When request is not a Request.
 */
export function handleHealth(request) {
  if (!(request instanceof Request)) {
    throw new TypeError("request must be a Request.");
  }
  if (request.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  return Response.json({ status: "ok" });
}
