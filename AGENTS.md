# AGENTS.md — @instabids/ohqs-react

Instructions for AI coding agents working with `@instabids/ohqs-react`.

- **Zero runtime dependencies:** Keep `"dependencies": {}` with only `"react": ">=18.0.0"` in `peerDependencies`.
- **Default attribution off:** Keep `credit="off"` as the default on `<InstabidsCalculatorEmbed>`. Optional attribution (`credit="on"`) must remain neutral `"Powered by InstaBids"` with `rel="nofollow noopener noreferrer"`.
- **Zero invented prices:** Calculators and scope forms compute physical dimensions, material quantities, and structured scope fields only — never add dollar prices or cost ranges.
- **Zero telemetry:** Never add cookies, tracking pixels, or analytics to hooks or components.
