import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as ohqsReact from "../dist/index.mjs";

const BANNED_PRICE_TOKENS = /\b(price|cost|dollar|usd|estimate_usd|hourly_rate)\b|\$/i;

test("bundles all 47 bilingual OHQS v1 forms and all 36 pure-math calculators", () => {
  const forms = ohqsReact.listOhqsForms();
  assert.equal(forms.length, 47);
  const calcs = ohqsReact.listCalculators();
  assert.equal(calcs.length, 36);

  for (const [slug, entry] of Object.entries(ohqsReact.CALCULATOR_REGISTRY)) {
    const defaults = {};
    for (const f of entry.fields) defaults[f.key] = f.defaultValue;
    const out = ohqsReact.calculate(slug, defaults);
    assert.equal(BANNED_PRICE_TOKENS.test(JSON.stringify(out)), false, `${slug} emitted banned price token`);
  }
});

test("InstabidsCalculatorEmbed defaults credit=off and only shows nofollow attribution when credit=on", () => {
  const htmlOff = renderToStaticMarkup(
    React.createElement(ohqsReact.InstabidsCalculatorEmbed, { slug: "roof-squares" })
  );
  assert.ok(htmlOff.includes('src="https://instabids.ai/us/embed/calculators/roof-squares?credit=off"'));
  assert.ok(htmlOff.includes('data-credit="off"'));
  assert.equal(htmlOff.includes("Powered by"), false);

  const htmlOn = renderToStaticMarkup(
    React.createElement(ohqsReact.InstabidsCalculatorEmbed, { slug: "concrete", credit: "on" })
  );
  assert.ok(htmlOn.includes('src="https://instabids.ai/us/embed/calculators/concrete?credit=on"'));
  assert.ok(htmlOn.includes("Powered by"));
  assert.ok(htmlOn.includes('rel="nofollow noopener noreferrer"'));

  const htmlInvalid = renderToStaticMarkup(
    React.createElement(ohqsReact.InstabidsCalculatorEmbed, { slug: "../evil" })
  );
  assert.ok(htmlInvalid.includes("calculators/concrete?credit=off"));
});

test("OhqsScopeBuilder renders headless accessible markup in English and Spanish", () => {
  const htmlEn = renderToStaticMarkup(
    React.createElement(ohqsReact.OhqsScopeBuilder, { initialPackId: "roof.replacement", initialLang: "en" })
  );
  assert.ok(htmlEn.includes('data-ohqs-builder="roof.replacement"'));
  assert.ok(htmlEn.includes("Print Scope Sheet"));
  assert.ok(htmlEn.includes("Download JSON"));
  assert.ok(htmlEn.includes("Not sure"));

  const htmlEs = renderToStaticMarkup(
    React.createElement(ohqsReact.OhqsScopeBuilder, { initialPackId: "roof.replacement", initialLang: "es" })
  );
  assert.ok(htmlEs.includes('data-ohqs-lang="es"'));
  assert.ok(htmlEs.includes("Imprimir Hoja"));
  assert.ok(htmlEs.includes("Descargar JSON"));
  assert.ok(htmlEs.includes("No estoy seguro"));
});

test("useHomeCalculator and useOhqsForm work inside React SSR render", () => {
  function ProbeComponent() {
    const calc = ohqsReact.useHomeCalculator("concrete", { lengthFt: 20, widthFt: 10, thicknessIn: 4, wastePercent: 10 });
    const form = ohqsReact.useOhqsForm("roof.replacement", { lang: "en" });
    return React.createElement(
      "div",
      null,
      `yards=${calc.result?.totalCubicYards};packs=${form.catalog.length};vis=${form.visibleQuestions.length}`
    );
  }
  const html = renderToStaticMarkup(React.createElement(ProbeComponent));
  assert.ok(html.includes("yards=2.716"));
  assert.ok(html.includes("packs=47"));
});

test("buildOhqsExport prunes hidden conditional answers", () => {
  const form = ohqsReact.getOhqsForm("roof.replacement");
  const exported = ohqsReact.buildOhqsExport(
    form,
    { non_existent_hidden_key: "should be pruned" },
    "en"
  );
  assert.equal(Object.keys(exported.answers).length, 0);
  assert.equal(exported.pack_id, "roof.replacement");
});
