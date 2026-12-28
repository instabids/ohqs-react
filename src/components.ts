/**
 * Headless React 18/19 components for Open Home Quote Standard (OHQS v1) bilingual scope forms
 * and keyless, zero-cookie InstaBids sizing calculator embeds.
 *
 * credit defaults to "off". Optional attribution uses neutral text with rel="nofollow noopener noreferrer".
 * Zero runtime dependencies, zero cookies, zero telemetry, zero invented prices.
 */

import * as React from "react";
import { useOhqsForm } from "./hooks.js";
import { NOT_SURE, type OhqsExportPayload, type OhqsLang } from "./ohqs.js";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_EMBED_BASE = "https://instabids.ai/us/embed/calculators";
const DEFAULT_CREDIT_URL = "https://instabids.ai/us/calculators";

export interface InstabidsCalculatorEmbedProps {
  slug: string;
  credit?: "off" | "on";
  height?: number;
  title?: string;
  className?: string;
  iframeStyle?: React.CSSProperties;
}

export function normalizeCalculatorSlug(raw: string): string {
  const s = String(raw ?? "").trim().toLowerCase();
  return SLUG_RE.test(s) ? s : "concrete";
}

export function InstabidsCalculatorEmbed({
  slug,
  credit = "off",
  height = 520,
  title = "Home project sizing calculator",
  className,
  iframeStyle,
}: InstabidsCalculatorEmbedProps): React.ReactElement {
  const safeSlug = normalizeCalculatorSlug(slug);
  const creditMode = credit === "on" ? "on" : "off";
  const src = `${DEFAULT_EMBED_BASE}/${safeSlug}?credit=${creditMode}`;

  const defaultStyle: React.CSSProperties = {
    width: "100%",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    background: "#ffffff",
    ...iframeStyle,
  };

  return React.createElement(
    "div",
    { className, "data-instabids-calc-embed": safeSlug, "data-credit": creditMode },
    React.createElement("iframe", {
      src,
      title,
      width: "100%",
      height,
      loading: "lazy",
      referrerPolicy: "no-referrer",
      sandbox: "allow-scripts allow-forms allow-same-origin",
      style: defaultStyle,
    }),
    creditMode === "on"
      ? React.createElement(
          "p",
          {
            "data-ohqs-credit": "true",
            style: { margin: "0.45rem 0 0", fontSize: "0.78rem", color: "#64748b" },
          },
          "Powered by ",
          React.createElement(
            "a",
            {
              href: DEFAULT_CREDIT_URL,
              target: "_blank",
              rel: "nofollow noopener noreferrer",
              style: { color: "#0f766e" },
            },
            "InstaBids"
          )
        )
      : null
  );
}

export interface OhqsScopeBuilderProps {
  initialPackId?: string;
  initialLang?: OhqsLang;
  showPackSelector?: boolean;
  showLanguageToggle?: boolean;
  showExportButtons?: boolean;
  className?: string;
  onExport?: (payload: OhqsExportPayload) => void;
}

export function OhqsScopeBuilder({
  initialPackId = "roof.replacement",
  initialLang = "en",
  showPackSelector = true,
  showLanguageToggle = true,
  showExportButtons = true,
  className,
  onExport,
}: OhqsScopeBuilderProps): React.ReactElement {
  const {
    catalog,
    packId,
    setPackId,
    lang,
    setLang,
    answers,
    setAnswer,
    visibleQuestions,
    answeredCount,
    downloadJson,
  } = useOhqsForm(initialPackId, { lang: initialLang });

  const handleExport = () => {
    const payload = downloadJson();
    if (onExport) onExport(payload);
  };

  return React.createElement(
    "section",
    { className, "data-ohqs-builder": packId, "data-ohqs-lang": lang },
    React.createElement(
      "div",
      { "data-ohqs-toolbar": "true" },
      showPackSelector
        ? React.createElement(
            "select",
            {
              "aria-label": lang === "en" ? "Project scope pack" : "Paquete de alcance",
              "data-ohqs-pack-select": "true",
              value: packId,
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setPackId(e.target.value),
            },
            catalog.map((item) =>
              React.createElement(
                "option",
                { key: item.pack_id, value: item.pack_id },
                `${item.pack_id} (${item.job_mode})`
              )
            )
          )
        : null,
      showLanguageToggle
        ? React.createElement(
            "div",
            { "data-ohqs-lang-toggle": "true", role: "group", "aria-label": "Language" },
            React.createElement(
              "button",
              {
                type: "button",
                "data-active": lang === "en" ? "true" : "false",
                onClick: () => setLang("en"),
              },
              "English"
            ),
            React.createElement(
              "button",
              {
                type: "button",
                "data-active": lang === "es" ? "true" : "false",
                onClick: () => setLang("es"),
              },
              "Español"
            )
          )
        : null,
      React.createElement(
        "span",
        { "data-ohqs-progress": "true" },
        `${answeredCount} / ${visibleQuestions.length}`
      )
    ),
    React.createElement(
      "div",
      { "data-ohqs-questions": "true" },
      visibleQuestions.map((q) => {
        const current = answers[q.id] ?? "";
        const isChoice = q.answer.type === "choice" && Array.isArray(q.answer.options);
        return React.createElement(
          "fieldset",
          { key: q.id, "data-ohqs-question": q.id },
          React.createElement("legend", null, q.label[lang]),
          React.createElement("p", { "data-ohqs-ask": "true" }, q.ask[lang]),
          isChoice
            ? React.createElement(
                "div",
                { "data-ohqs-options": "true" },
                (q.answer.options ?? []).map((opt) =>
                  React.createElement(
                    "button",
                    {
                      key: opt.en,
                      type: "button",
                      "data-selected": current === opt[lang] ? "true" : "false",
                      onClick: () => setAnswer(q.id, opt[lang]),
                    },
                    opt[lang]
                  )
                ),
                React.createElement(
                  "button",
                  {
                    type: "button",
                    "data-selected": current === NOT_SURE[lang] ? "true" : "false",
                    onClick: () => setAnswer(q.id, NOT_SURE[lang]),
                  },
                  NOT_SURE[lang]
                )
              )
            : React.createElement(
                "div",
                { "data-ohqs-input-row": "true" },
                React.createElement("input", {
                  type: "text",
                  value: current,
                  placeholder: lang === "en" ? "Enter details" : "Ingrese detalles",
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                    setAnswer(q.id, e.target.value),
                }),
                React.createElement(
                  "button",
                  {
                    type: "button",
                    "data-selected": current === NOT_SURE[lang] ? "true" : "false",
                    onClick: () => setAnswer(q.id, NOT_SURE[lang]),
                  },
                  NOT_SURE[lang]
                )
              )
        );
      })
    ),
    showExportButtons
      ? React.createElement(
          "div",
          { "data-ohqs-actions": "true" },
          React.createElement(
            "button",
            {
              type: "button",
              onClick: () => {
                if (typeof window !== "undefined") window.print();
              },
            },
            lang === "en" ? "Print Scope Sheet" : "Imprimir Hoja"
          ),
          React.createElement(
            "button",
            { type: "button", onClick: handleExport },
            lang === "en" ? "Download JSON" : "Descargar JSON"
          )
        )
      : null
  );
}
