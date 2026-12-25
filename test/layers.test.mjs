import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import test from "node:test";
import { SourceTextModule } from "node:vm";

const root = new URL("../inside/", import.meta.url);

function checkLayer(file, source) {
  // Parse static imports and re-exports without linking or evaluating the module.
  const parsed = new SourceTextModule(source, { identifier: file });
  assert.doesNotMatch(source, /\b(?:import|require)\s*(?:\/\*[\s\S]*?\*\/\s*)?\(/, "dynamic load");
  const owner = file.split("/")[0];
  for (const { specifier } of parsed.moduleRequests) {
    assert.match(specifier, /^\.\.?\/[a-z0-9_./-]+\.mjs$/, "external import " + specifier);
    const target = posix.join(posix.dirname(file), specifier);
    const layer = target.split("/")[0];
    assert.ok(layer === owner || layer === "shared", file + " cannot depend on " + target);
  }
}

test("inside modules depend only on their own module or shared rules", () => {
  const paths = readdirSync(root, { recursive: true }).map(path => path.replaceAll("\\", "/"));
  const files = paths.filter(path => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(path));
  for (const module of ["editing", "workflows", "preview"]) {
    assert.ok(files.includes(module + "/ports.mjs"), module);
  }
  for (const file of files) {
    assert.match(file, /\.mjs$/);
    checkLayer(file, readFileSync(new URL(file, root), "utf8"));
  }
});

test("guard rejects built-ins, sibling modules, re-exports outside and dynamic loads", () => {
  const check = code => checkLayer("editing/ports.mjs", code);
  check('import "../shared/permission.mjs"');
  check('export * from "./local.mjs"');
  assert.throws(() => check('import "node:fs"'), /external import/);
  assert.throws(() => check('import "../preview/ports.mjs"'), /cannot depend/);
  assert.throws(() => check('export * from "../../stubs/adapters.mjs"'), /cannot depend/);
  assert.throws(() => check("import(name)"), /dynamic load/);
});
