import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// A fixture checker for the keyword subset in this directory only.
const supported = new Set([
  "$schema", "$id", "title", "$defs", "$ref", "type", "enum", "pattern", "not",
  "oneOf", "required", "properties", "additionalProperties", "items",
  "minimum", "minItems", "minLength"
]);

function checkDefinition(schema, defs) {
  for (const key of Object.keys(schema)) assert.ok(supported.has(key), "Unsupported keyword " + key);
  if (schema.$ref) {
    assert.match(schema.$ref, /^#\/\$defs\/[\w-]+$/);
    assert.ok(Object.hasOwn(defs, schema.$ref.split("/").at(-1)), schema.$ref);
  }
  const children = [
    ...Object.values(schema.$defs ?? {}),
    ...Object.values(schema.properties ?? {}),
    ...(schema.oneOf ?? []),
    schema.not, schema.items, schema.additionalProperties
  ];
  for (const child of children) {
    if (child !== undefined) checkDefinition(child, defs);
  }
}

function matchesType(type, value) {
  if (type === "integer") return Number.isInteger(value);
  if (type === "number") return Number.isFinite(value);
  if (type === "null") return value === null;
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  return typeof value === type;
}

function accepts(schema, value, defs) {
  const matches = part => accepts(part, value, defs);
  if (schema.$ref && !matches(defs[schema.$ref.split("/").at(-1)])) return false;
  if (schema.type && ![schema.type].flat().some(type => matchesType(type, value))) return false;
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (schema.not && matches(schema.not)) return false;
  if (schema.oneOf && schema.oneOf.filter(matches).length !== 1) return false;
  if (typeof value === "number" && value < schema.minimum) return false;
  if (typeof value === "string") {
    if ([...value].length < schema.minLength) return false;
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) return false;
  }
  if (Array.isArray(value)) {
    if (value.length < schema.minItems) return false;
    return !schema.items || value.every(item => accepts(schema.items, item, defs));
  }
  if (!matchesType("object", value)) return true;
  if (schema.required?.some(key => !Object.hasOwn(value, key))) return false;
  const props = schema.properties ?? {};
  return Object.entries(value).every(([key, item]) => {
    const field = Object.hasOwn(props, key) ? props[key] : schema.additionalProperties;
    return field === undefined || accepts(field, item, defs);
  });
}

function contract(name) {
  const url = new URL("../schemas/" + name + ".schema.json", import.meta.url);
  const schema = JSON.parse(readFileSync(url, "utf8"));
  checkDefinition(schema, schema.$defs);
  return value => accepts(schema, value, schema.$defs);
}

test("schema checker rejects missing references and unhandled keywords", () => {
  assert.throws(() => checkDefinition({ $ref: "#/$defs/missing" }, {}), /missing/);
  assert.throws(() => checkDefinition({ items: { maximum: 10 } }, {}), /maximum/);
});

test("plugin manifest requires identity and confines relative paths", () => {
  const valid = contract("plugin");
  const manifest = { id: "demo", name: "Demo", version: "1" };
  assert.ok(valid({ ...manifest, connector: "lib/demo.mjs" }));
  assert.ok(!valid({ id: "demo", name: "Demo" }));
  assert.ok(!valid({ ...manifest, id: "Bad Id" }));
  for (const connector of ["", "../other", "lib/../other", "..\\other", "/outside"]) {
    assert.ok(!valid({ ...manifest, connector }), connector);
  }
});

test("each plugin view selects exactly one supported presentation", () => {
  const valid = contract("plugin");
  const view = { id: "panel", title: "Panel" };
  const acceptsView = fields => valid({
    id: "demo", name: "Demo", version: "1", views: [{ ...view, ...fields }]
  });
  assert.ok(acceptsView({ page: "index.html" }));
  assert.ok(acceptsView({ builtin: "publish" }));
  assert.ok(!acceptsView({}));
  assert.ok(!acceptsView({ page: "index.html", builtin: "publish" }));
});

test("workflow validates every input, including count and typed options", () => {
  const valid = contract("workflow");
  const workflow = input => ({ id: "demo", output: "video", inputs: { frame: input } });
  assert.ok(valid(workflow({ type: "image", count: 2 })));
  assert.ok(valid(workflow({ type: "number", options: [1, "auto"] })));
  for (const input of [{}, { type: "binary" }, { type: "text", options: [] },
    { type: "image", count: 0 }, { type: "image", count: 1.5 }, { type: "text", options: [false] }]) {
    assert.ok(!valid(workflow(input)), JSON.stringify(input));
  }
});

test("result keeps unknown submission distinct from confirmed completion", () => {
  const valid = contract("run-result");
  const result = { files: [], texts: [], submissionState: "unknown", cost: null };
  assert.ok(valid(result));
  assert.ok(valid({ ...result, submissionState: "submitted", files: ["clip.mp4"], cost: "1.5" }));
  assert.ok(!valid({ files: [] }));
  assert.ok(!valid({ ...result, submissionState: "maybe" }));
  assert.ok(!valid({ ...result, cost: true }));
  assert.ok(!valid({ ...result, files: [""] }));
});
