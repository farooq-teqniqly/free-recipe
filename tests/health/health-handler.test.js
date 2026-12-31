import { describe, expect, it } from "vitest";
import { handleHealth } from "../../src/health/health-handler.js";

describe("handleHealth", () => {
  it("GetRequest_ReturnsOkStatus", async () => {
    // Arrange
    const request = new Request("https://example.test/api/health");

    // Act
    const response = handleHealth(request);

    // Assert
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("PostRequest_Returns405", () => {
    // Arrange
    const request = new Request("https://example.test/api/health", { method: "POST" });

    // Act
    const response = handleHealth(request);

    // Assert
    expect(response.status).toBe(405);
  });

  it("NotARequest_Throws", () => {
    // Arrange / Act / Assert
    expect(() => handleHealth({})).toThrow(TypeError);
  });
});
