import { handleHealth } from "./health/health-handler.js";

export default {
  /**
   * Worker entry point; routes /api/* requests.
   *
   * @param {Request} request The incoming request.
   * @returns {Promise<Response>} The route's response, or 404 for an unknown path.
   */
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/health") {
      return handleHealth(request);
    }
    return Response.json({ error: "Not found" }, { status: 404 });
  },
};
