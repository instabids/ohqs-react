# `@instabids/ohqs-react` — Headless React 18/19 Hooks & Components

Zero-dependency headless **React 18/19** hooks and components for the **Open Home Quote Standard (OHQS v1)** and **36 pure-math residential trade geometry/sizing calculators**, maintained openly by **InstaBids Labs, Inc.**

- **Interactive Playground (GitHub Pages):** [instabids.github.io/ohqs-react](https://instabids.github.io/ohqs-react/)
- **Open Home Quote Standard (OHQS v1.1.0):** [instabids/open-home-quote-standard](https://github.com/instabids/open-home-quote-standard)
- **Web Calculator Directory (201+ calculators):** [instabids.ai/us/calculators](https://instabids.ai/us/calculators) ([`index.json`](https://instabids.ai/us/calculators/index.json))

> **Product boundary:** Every calculator and scope form computes physical dimensions, engineering sizing, material quantities, and structured scope fields only — **never invented dollar prices or cost estimates**. Zero cookies, zero analytics, `credit="off"` by default.

## Installation

Install directly from a pinned GitHub Release tarball (or npm once published):

```bash
npm install https://github.com/instabids/ohqs-react/releases/download/v1.0.0/instabids-ohqs-react-1.0.0.tgz
```

Peer dependency: `react >= 18.0.0`. Runtime dependencies: **0**.

## Exports

### 1. `useOhqsForm(initialPackId?, options?)`
Offline React hook across all **47 bilingual (English + Spanish) OHQS v1 scope forms** with conditional follow-up question resolution and pruned JSON export:

```tsx
import { useOhqsForm } from "@instabids/ohqs-react";

export function ScopeCard() {
  const {
    packId,
    setPackId,
    catalog,
    lang,
    setLang,
    visibleQuestions,
    answers,
    setAnswer,
    downloadJson,
  } = useOhqsForm("roof.replacement", { lang: "en" });

  return (
    <div>
      <button onClick={() => setLang(lang === "en" ? "es" : "en")}>
        {lang === "en" ? "Español" : "English"}
      </button>
      <p>{visibleQuestions.length} active questions across {catalog.length} OHQS packs</p>
      <button onClick={downloadJson}>Download OHQS JSON</button>
    </div>
  );
}
```

### 2. `useHomeCalculator(initialSlug?, initialInput?)`
Offline pure-math React hook across all **36 residential trade geometry, sizing, and material-quantity calculators**:

```tsx
import { useHomeCalculator } from "@instabids/ohqs-react";

export function ConcreteSizer() {
  const { input, setField, result, error } = useHomeCalculator("concrete", {
    lengthFt: 20,
    widthFt: 10,
    thicknessIn: 4,
    wastePercent: 10,
  });

  return (
    <div>
      <input
        type="number"
        value={input.lengthFt}
        onChange={(e) => setField("lengthFt", Number(e.target.value))}
      />
      {error ? <p>{error}</p> : <pre>{JSON.stringify(result, null, 2)}</pre>}
    </div>
  );
}
```

### 3. `<OhqsScopeBuilder />`
Headless, style-ready React component with semantic `data-ohqs-*` attributes, pack selector, English/Spanish toggle, `"Not sure"` / `"No estoy seguro"` buttons, print button, and JSON export callback.

### 4. `<InstabidsCalculatorEmbed />`
Keyless, zero-cookie sandboxed calculator embed (`credit="off"` default). When `credit="on"` is explicitly passed, renders neutral `"Powered by InstaBids"` with `rel="nofollow noopener noreferrer"`.

```tsx
import { InstabidsCalculatorEmbed } from "@instabids/ohqs-react";

<InstabidsCalculatorEmbed slug="roof-squares" credit="off" />
```

## Development & Testing

```bash
npm install
npm run typecheck
npm test
npm run build:demo
```

## License

- Library code, hooks, components, and demo: [MIT License](LICENSE)
- Bundled OHQS v1 bilingual question wording (`data/forms.json`): [CC BY 4.0](DATA-LICENSE.md)
