import { describe, expect, it } from "vitest";
import worker from "../src/index.js";

describe("worker.fetch", () => {
  it("HealthPath_ReturnsOk", async () => {
    // Arrange
    const request = new Request("https://example.test/api/health");

    // Act
    const response = await worker.fetch(request);

    // Assert
    expect(response.status).toBe(200);
  });

  it("UnknownPath_Returns404", async () => {
    // Arrange
    const request = new Request("https://example.test/api/nope");

    // Act
    const response = await worker.fetch(request);

    // Assert
    expect(response.status).toBe(404);
  });
});
