import React, { useState } from "react";
import {
  InstabidsCalculatorEmbed,
  OhqsScopeBuilder,
  useHomeCalculator,
} from "@instabids/ohqs-react";

type Tab = "calculator" | "scope" | "embed";

function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, (_, ch: string) => " " + ch)
    .replace(/^./, (c) => c.toUpperCase());
}

export function App() {
  const [tab, setTab] = useState<Tab>("calculator");
  const [embedSlug, setEmbedSlug] = useState("concrete");
  const [lastExport, setLastExport] = useState<string>("");
  const calc = useHomeCalculator("concrete");

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: "#f8fafc", color: "#0f172a", minHeight: "100vh" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .wrap { max-width: 1020px; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
        .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.25rem; margin-top: 1.25rem; }
        .tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; }
        .btn { border: 1px solid #cbd5e1; background: #fff; color: #0f172a; padding: 0.48rem 0.9rem; border-radius: 8px; cursor: pointer; font-size: 0.9rem; }
        .btn.active { background: #0f766e; color: #fff; border-color: #0f766e; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
        .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.82rem; font-weight: 600; color: #475569; }
        .field input, .field select, [data-ohqs-pack-select], [data-ohqs-input-row] input {
          padding: 0.5rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.92rem; background: #fff;
        }
        .metric { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.65rem 0.75rem; }
        .metric .k { font-size: 0.76rem; color: #475569; }
        .metric .v { font-size: 1.15rem; font-weight: 700; margin-top: 0.15rem; }
        [data-ohqs-toolbar] { display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center; margin-bottom: 1rem; }
        [data-ohqs-lang-toggle], [data-ohqs-options], [data-ohqs-input-row], [data-ohqs-actions] { display: flex; flex-wrap: wrap; gap: 0.45rem; }
        [data-ohqs-builder] button { border: 1px solid #cbd5e1; background: #fff; color: #0f172a; padding: 0.42rem 0.8rem; border-radius: 8px; cursor: pointer; font-size: 0.86rem; }
        [data-ohqs-builder] button[data-active="true"], [data-ohqs-builder] button[data-selected="true"] { background: #0f766e; color: #fff; border-color: #0f766e; }
        [data-ohqs-question] { border: none; border-top: 1px solid #e2e8f0; padding: 0.9rem 0; margin: 0; }
        [data-ohqs-question] legend { font-size: 0.82rem; color: #475569; padding: 0; }
        [data-ohqs-ask] { font-weight: 600; margin: 0.25rem 0 0.6rem; }
        [data-ohqs-actions] { margin-top: 1rem; }
        pre { background: #0f172a; color: #e2e8f0; padding: 0.9rem; border-radius: 8px; overflow-x: auto; font-size: 0.82rem; }
        @media print { .no-print { display: none !important; } }
      `}</style>

      <div className="wrap">
        <header className="no-print">
          <h1 style={{ margin: "0 0 0.35rem" }}>@instabids/ohqs-react — Interactive Playground</h1>
          <p style={{ margin: 0, color: "#475569", maxWidth: "74ch" }}>
            Zero-dependency headless React 18/19 hooks &amp; components wrapping 36 pure-math residential trade
            geometry/sizing calculators and 47 bilingual Open Home Quote Standard (OHQS v1) scope forms.
            Zero cookies, zero telemetry, strictly physical quantities &amp; scopes (never invented prices).
          </p>
          <div className="tabs">
            <button type="button" className={`btn ${tab === "calculator" ? "active" : ""}`} onClick={() => setTab("calculator")}>
              useHomeCalculator (36)
            </button>
            <button type="button" className={`btn ${tab === "scope" ? "active" : ""}`} onClick={() => setTab("scope")}>
              &lt;OhqsScopeBuilder /&gt; (47 Bilingual)
            </button>
            <button type="button" className={`btn ${tab === "embed" ? "active" : ""}`} onClick={() => setTab("embed")}>
              &lt;InstabidsCalculatorEmbed /&gt;
            </button>
          </div>
        </header>

        {tab === "calculator" && (
          <section className="card">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: "0 0 0.2rem" }}>{calc.entry.title}</h2>
                <p style={{ margin: 0, color: "#475569", fontSize: "0.9rem" }}>{calc.entry.description}</p>
              </div>
              <select
                aria-label="Select calculator"
                value={calc.slug}
                onChange={(e) => calc.setSlug(e.target.value)}
                style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              >
                {calc.catalog.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.title} ({item.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid">
              {calc.entry.fields.map((field) => (
                <label key={field.key} className="field">
                  {field.label}
                  {field.type === "select" && field.options ? (
                    <select
                      value={String(calc.input[field.key] ?? field.defaultValue)}
                      onChange={(e) => calc.setField(field.key, e.target.value)}
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      step={field.step}
                      min={field.min}
                      value={String(calc.input[field.key] ?? field.defaultValue)}
                      onChange={(e) => calc.setField(field.key, Number(e.target.value))}
                    />
                  )}
                </label>
              ))}
            </div>

            {calc.error && (
              <div style={{ marginTop: "0.85rem", padding: "0.7rem", borderRadius: "8px", background: "#fef2f2", color: "#991b1b" }}>
                {calc.error}
              </div>
            )}

            {calc.result && (
              <div className="grid">
                {Object.entries(calc.result).map(([k, v]) => (
                  <div key={k} className="metric">
                    <div className="k">{formatKey(k)}</div>
                    <div className="v">{String(v)}</div>
                  </div>
                ))}
              </div>
            )}

            <pre style={{ marginTop: "1rem" }}>{`import { useHomeCalculator } from "@instabids/ohqs-react";

const { result, setField } = useHomeCalculator("${calc.slug}", ${JSON.stringify(calc.input)});
// ${JSON.stringify(calc.result)}`}</pre>
          </section>
        )}

        {tab === "scope" && (
          <section className="card">
            <h2 style={{ margin: "0 0 0.25rem" }}>Headless Bilingual Scope Sheet (OHQS v1)</h2>
            <p className="no-print" style={{ margin: "0 0 1rem", color: "#475569", fontSize: "0.9rem" }}>
              Answers stay local in memory until you print or export JSON. Conditional follow-up questions resolve offline.
            </p>
            <OhqsScopeBuilder
              initialPackId="roof.replacement"
              onExport={(payload) => setLastExport(JSON.stringify(payload, null, 2))}
            />
            {lastExport && (
              <pre style={{ marginTop: "1rem" }}>{lastExport}</pre>
            )}
          </section>
        )}

        {tab === "embed" && (
          <section className="card">
            <h2 style={{ margin: "0 0 0.25rem" }}>Keyless Zero-Cookie Calculator Embed</h2>
            <p style={{ margin: "0 0 0.75rem", color: "#475569", fontSize: "0.9rem" }}>
              Ships with <code>credit="off"</code> by default, zero API keys, and sandboxed iframes.
            </p>
            <div className="tabs" style={{ marginBottom: "1rem" }}>
              {["concrete", "roof-squares", "btu-hvac-sizing", "deck-boards", "paint", "gravel"].map((s) => (
                <button key={s} type="button" className={`btn ${embedSlug === s ? "active" : ""}`} onClick={() => setEmbedSlug(s)}>
                  {s}
                </button>
              ))}
            </div>
            <InstabidsCalculatorEmbed slug={embedSlug} credit="off" />
          </section>
        )}

        <footer className="no-print" style={{ marginTop: "2rem", paddingTop: "1rem", borderTop: "1px solid #e2e8f0", color: "#475569", fontSize: "0.85rem" }}>
          Maintained openly under MIT (code) &amp; CC BY 4.0 (OHQS v1 questions) by{" "}
          <strong>InstaBids Labs, Inc.</strong> (
          <a href="https://instabids.ai" target="_blank" rel="nofollow noopener noreferrer" style={{ color: "#0f766e" }}>
            instabids.ai
          </a>
          ).{" "}
          <a href="https://github.com/instabids/ohqs-react" target="_blank" rel="noopener noreferrer" style={{ color: "#0f766e" }}>
            GitHub Repository
          </a>{" "}
          ·{" "}
          <a href="https://instabids.ai/us/calculators/index.json" target="_blank" rel="nofollow noopener noreferrer" style={{ color: "#0f766e" }}>
            Live Calculator Index
          </a>
        </footer>
      </div>
    </div>
  );
}
