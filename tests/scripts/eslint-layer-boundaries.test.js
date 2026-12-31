import path from "node:path";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import { layerBoundaries } from "../../scripts/eslint-layer-boundaries.js";

const root = path.resolve(import.meta.dirname, "../..");

function lint(file, code, { cwd = root } = {}) {
  // Every file, because ESLint resolves the config's own pattern against its cwd.
  return new Linter({ cwd })
    .verify(code, [{ ...layerBoundaries, files: ["**/*.js"] }], { filename: path.join(root, file) })
    .map(({ messageId, message }) => messageId ?? message);
}

describe("layerBoundaries", () => {
  it.each([
    ["src/orders/domain/order.js", "./order-id.js"],
    ["src/orders/domain/lines/line.js", "../order-id.js"],
    ["src/orders/domain/order.js", "../../shared-kernel/clock.js"],
    ["src/orders/application/place-order.js", "../domain/order.js"],
    ["src/orders/application/place-order.js", "some-package"],
    ["src/orders/infrastructure/d1/order-repository.js", "../../domain/order.js"],
    ["src/orders/infrastructure/d1/order-repository.js", "../../application/place-order.js"],
    ["src/orders/infrastructure/d1/order-repository.js", "node:crypto"],
    ["src/shared-kernel/ids/id.js", "../clock.js"],
    ["src/index.js", "./orders/infrastructure/d1/order-repository.js"],
    ["src/domain/order.js", "./order-id.js"],
    ["src/web/js/orders/application/place-order.js", "../domain/order.js"],
    ["src/web/js/orders/application/place-order.js", "/js/orders/domain/order.js"],
    ["src/web/js/orders/application/place-order.js", "https://cdn.example/lib.js"],
    ["src/web/js/orders/application/place-order.js", "//cdn.example/lib.js"],
  ])("%sImports%s_IsAllowed", (file, specifier) => {
    // Arrange
    const code = `import "${specifier}";`;

    // Act
    const violations = lint(file, code);

    // Assert
    expect(violations).toEqual([]);
  });

  it.each([
    ["src/orders/domain/order.js", "../application/place-order.js", "layer"],
    ["src/orders/domain/lines/line.js", "../../infrastructure/order-repository.js", "layer"],
    ["src/orders/application/place-order.js", "../infrastructure/order-repository.js", "layer"],
    ["src/domain/order.js", "../infrastructure/order-repository.js", "layer"],
    ["src/orders/domain/order.js", "../../customers/domain/customer-id.js", "context"],
    ["src/orders/infrastructure/http.js", "../../customers/infrastructure/http.js", "context"],
    ["src/web/js/orders/domain/order.js", "../../../../orders/domain/order.js", "context"],
    ["src/orders/infrastructure/http.js", "../../customers/index.js", "unlayered"],
    ["src/orders/domain/order.js", "../index.js", "unlayered"],
    ["src/orders/domain/order.js", "..", "unlayered"],
    ["src/orders/domain/order.js", "../../../package.json", "unlayered"],
    ["src/orders/domain/order.js", "some-package", "package"],
    ["src/orders/domain/order.js", "node:crypto", "package"],
    ["src/orders/domain/order.js", "/js/orders/infrastructure/http.js", "package"],
    ["src/web/js/orders/domain/order.js", "/js/orders/infrastructure/http.js", "layer"],
    ["src/web/js/orders/application/place-order.js", "/js/customers/domain/id.js", "context"],
    ["src/shared-kernel/clock.js", "../orders/domain/order.js", "sharedKernel"],
  ])("%sImports%s_Reports%s", (file, specifier, messageId) => {
    // Arrange
    const code = `import "${specifier}";`;

    // Act
    const violations = lint(file, code);

    // Assert
    expect(violations).toEqual([messageId]);
  });

  it.each([
    ['import { a } from "../infrastructure/a.js";'],
    ['export { a } from "../infrastructure/a.js";'],
    ['export * from "../infrastructure/a.js";'],
    ['export const load = () => import("../infrastructure/a.js");'],
    ["export const load = () => import(`../infrastructure/a.js`);"],
  ])("%s_IsReported", (code) => {
    // Arrange
    const file = "src/orders/domain/order.js";

    // Act
    const violations = lint(file, code);

    // Assert
    expect(violations).toEqual(["layer"]);
  });

  it.each([
    ["export const a = 1;"],
    ["export const load = (name) => import(name);"],
    ["export const load = (name) => import(`./${name}.js`);"],
  ])("%s_IsIgnored", (code) => {
    // Arrange
    const file = "src/orders/domain/order.js";

    // Act
    const violations = lint(file, code);

    // Assert
    expect(violations).toEqual([]);
  });

  it("EslintRunFromParentFolder_StillReports", () => {
    // Arrange
    const code = 'import "../infrastructure/a.js";';

    // Act
    const violations = lint("src/orders/domain/order.js", code, { cwd: path.dirname(root) });

    // Assert
    expect(violations).toEqual(["layer"]);
  });
});
