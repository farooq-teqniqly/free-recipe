import path from "node:path";

const SHARED_KERNEL = "shared-kernel";

// Not ESLint's cwd, which is a parent folder when an editor or a workspace runs ESLint from there.
const PROJECT_ROOT = path.resolve(import.meta.dirname, "..");

// The browser loads src/web from the site root, so "/js/a.js" there is src/web/js/a.js.
const WEB_ROOT = path.join(PROJECT_ROOT, "src", "web");

// Layers each layer may import from, within its own bounded context.
const ALLOWED_LAYERS = {
  domain: ["domain"],
  application: ["domain", "application"],
  infrastructure: ["domain", "application", "infrastructure"],
};

/**
 * Finds the bounded context and layer a file belongs to: the first folder under src/ named
 * after a layer (or shared-kernel) is the layer, and everything above it is the context.
 *
 * @param {string} file Absolute path of the file.
 * @returns {{ context: string, layer: string } | undefined} Undefined for a file in no layer.
 */
function locate(file) {
  const folders = path.relative(PROJECT_ROOT, file).split(path.sep).slice(0, -1);
  if (folders[0] !== "src") {
    return undefined;
  }
  const at = folders.findIndex(
    (name) => name === SHARED_KERNEL || Object.hasOwn(ALLOWED_LAYERS, name),
  );
  return at === -1 ? undefined : { context: folders.slice(0, at).join("/"), layer: folders[at] };
}

/**
 * Resolves a specifier that names a file of this project.
 *
 * @param {string} importer Absolute path of the importing file.
 * @param {string} specifier The specifier as written.
 * @returns {string | undefined} Absolute path, or undefined for a package or another URL.
 */
function resolveLocal(importer, specifier) {
  if (/^\.\.?(\/|$)/.test(specifier)) {
    return path.resolve(path.dirname(importer), specifier);
  }
  const isWebFile = importer.startsWith(WEB_ROOT + path.sep);
  return isWebFile && /^\/(?!\/)/.test(specifier) ? path.join(WEB_ROOT, specifier) : undefined;
}

/**
 * Reads the specifier of an import or export.
 *
 * @param {object | null | undefined} source The node's source.
 * @returns {string | undefined} Undefined when there is none or it is computed at run time.
 */
function readSpecifier(source) {
  if (source?.type === "TemplateLiteral" && source.expressions.length === 0) {
    return source.quasis[0].value.cooked;
  }
  return typeof source?.value === "string" ? source.value : undefined;
}

/**
 * Decides whether a layered file may import another file of this project.
 *
 * @param {{ context: string, layer: string }} from The importing file's location.
 * @param {{ context: string, layer: string } | undefined} to The imported file's location.
 * @returns {string | undefined} The message id of the broken rule, or undefined when allowed.
 */
function findViolation(from, to) {
  if (to?.layer === SHARED_KERNEL) {
    return undefined;
  }
  if (from.layer === SHARED_KERNEL) {
    return "sharedKernel";
  }
  if (!to) {
    return "unlayered";
  }
  if (to.context !== from.context) {
    return "context";
  }
  return ALLOWED_LAYERS[from.layer].includes(to.layer) ? undefined : "layer";
}

const rule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      package:
        "The domain layer must not import '{{specifier}}'. Pass the capability in, or put it behind a port.",
      sharedKernel: "The shared kernel must not import '{{specifier}}' from outside itself.",
      unlayered:
        "'{{specifier}}' is in no layer of this context. Pass it in from the composition root.",
      context:
        "'{{specifier}}' belongs to another bounded context. Share an identifier as a value, or define a port.",
      layer: "The {{layer}} layer must not import '{{specifier}}'. Dependencies point inward.",
    },
  },
  create(context) {
    const from = locate(context.filename);
    if (!from) {
      return {};
    }

    const check = ({ source }) => {
      const specifier = readSpecifier(source);
      if (specifier === undefined) {
        return;
      }
      const target = resolveLocal(context.filename, specifier);
      if (!target && from.layer !== "domain") {
        return;
      }
      const messageId = target ? findViolation(from, locate(target)) : "package";
      if (messageId) {
        context.report({ node: source, messageId, data: { specifier, layer: from.layer } });
      }
    };

    return {
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};

/**
 * ESLint config that enforces the layer and bounded-context rules described in
 * CLAUDE-domain-driven-design-js.md.
 */
export const layerBoundaries = {
  files: ["src/**/*.js"],
  plugins: { ddd: { rules: { "layer-boundaries": rule } } },
  rules: { "ddd/layer-boundaries": "error" },
};
