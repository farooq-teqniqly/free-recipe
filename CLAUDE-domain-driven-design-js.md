# Domain Modeling in JavaScript

How to apply `CLAUDE-domain-driven-design.md` in vanilla JavaScript. No compiler checks these types, so
constructors, tests and ESLint do that work.

## Layout

```text
src/<context>/domain/          entities, value objects, outcomes, repository ports
src/<context>/application/     use cases
src/<context>/infrastructure/  HTTP handlers, storage, clients of other services
src/shared-kernel/             technical building blocks, never domain concepts
src/index.js                   composition root: the only place that wires contexts together
```

Browser code uses the same folders under `src/web/js/`. The layer names and `shared-kernel` are reserved: the
lint rule reads the first folder with one of them as the layer, so never name a context after one.

`npm run lint` enforces the boundaries (`scripts/eslint-layer-boundaries.js`):

- Within a context, dependencies point inward: `infrastructure` to `application` to `domain`.
- A context imports only its own layers and the shared kernel. To use another context, share an
  identifier as a value, or define a port that the composition root implements.
- `domain` imports no packages or platform modules. The rule sees imports only, so also keep
  globals such as `fetch`, `Request`, `Date.now()` and `crypto.randomUUID()` out of it: pass the time
  and new ids in as arguments.

A port is a `@typedef` in `domain/` that describes the object the domain needs.

## Value objects

```js
/** Identifies a transfer. */
export class TransferId {
  #value;

  /**
   * @param {string} value The id, such as "TRF-01H8".
   * @throws {TypeError} When value is not a well-formed transfer id.
   */
  constructor(value) {
    if (typeof value !== "string" || !/^TRF-[0-9A-Z]+$/.test(value)) {
      throw new TypeError("value must be a transfer id.");
    }
    this.#value = value;
  }

  /**
   * @param {unknown} other The value to compare with.
   * @returns {boolean} True when other is the same transfer id.
   */
  equals(other) {
    return other instanceof TransferId && other.#value === this.#value;
  }

  toString() {
    return this.#value;
  }
}
```

- Take value objects as parameters and check them with `instanceof`. That check is what stops a raw
  string, or a different kind of id, from getting in.
- Compare with `equals`. `===`, `Map` keys and `Set` members go by object identity, so key
  collections on `toString()`.
- **In tests, compare `#private` values through `equals` or `toString()`.** `toEqual` and `toStrictEqual`
  cannot see private fields, so two different ids pass as equal.
- `Date` is mutable: copy it on the way in and on the way out.
- For untrusted input, add a static `parse` that returns a typed outcome. Catching the constructor's
  `TypeError` would also hide programming errors.

## States and outcomes

- One class per state. A transition returns an instance of the next state's class:
  `PendingTransfer.approve(approver)` returns an `ApprovedTransfer`.
- An outcome is a frozen object with a `kind`, described by a `@typedef` union:

```js
/**
 * @typedef {{ kind: "executed", transfer: ExecutedTransfer }} Executed
 * @typedef {{ kind: "expired", expiredAt: Date }} Expired
 * @typedef {Executed | Expired} ExecutionOutcome
 */
```

- Handle an outcome with a `switch` on `kind` whose `default` throws, and test every `kind`. This stands
  in for the exhaustiveness check a compiler would give.

## Crossing a boundary

`JSON.stringify` turns an object with only `#private` fields into `{}`, and a structured clone (Durable
Object storage, Queues) drops the class as well. Neither reports an error.

- Map domain objects to plain rows or DTOs explicitly, in `infrastructure/`.
- Rebuild them through their constructors when reading, so stored data is validated too.
