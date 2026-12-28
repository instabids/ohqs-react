const test = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ohqsReact = require("../dist/index.cjs");

test("CommonJS require() exports hooks, components, 47 forms, and 36 calculators", () => {
  assert.equal(ohqsReact.VERSION, "1.0.0");
  assert.equal(ohqsReact.listOhqsForms().length, 47);
  assert.equal(ohqsReact.listCalculators().length, 36);
  const html = renderToStaticMarkup(
    React.createElement(ohqsReact.InstabidsCalculatorEmbed, { slug: "concrete" })
  );
  assert.ok(html.includes("calculators/concrete?credit=off"));
});
