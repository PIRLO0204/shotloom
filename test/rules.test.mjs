import assert from "node:assert/strict";
import test from "node:test";
import { effectiveMode } from "../inside/shared/permission.mjs";
import { roomFor } from "../inside/shared/engine-pool.mjs";
import { files, timeline, draftPorts, connector, runtime } from "../stubs/adapters.mjs";

test("project permissions can only restrict the global mode", () => {
  const modes = ["readonly", "review", "ask", "full"];
  for (const [i, global] of modes.entries()) {
    for (const [j, project] of modes.entries()) {
      assert.equal(effectiveMode(global, project), modes[Math.min(i, j)]);
    }
    assert.equal(effectiveMode(global, null), global);
    assert.equal(effectiveMode(global, "invalid"), global);
  }
  assert.equal(effectiveMode("invalid"), "ask");
  assert.equal(effectiveMode("invalid", "review"), "review");
});

function slot(id, lastUsed, options = {}) {
  return Object.freeze({ id, lastUsed, idle: true, running: true, viewed: false, ...options });
}

test("pool proposes least-recently used idle engines without mutating the snapshot", () => {
  const engines = Object.freeze([
    slot("busy", 0, { idle: false }),
    slot("viewed", 1, { viewed: true }),
    slot("recent", 5),
    slot("old", 2),
    slot("cold", 0, { running: false })
  ]);
  assert.deepEqual(roomFor({ engines, limit: 5 }), { evict: [] });
  assert.deepEqual(roomFor({ engines, limit: 4 }), { evict: ["old"] });
  assert.deepEqual(roomFor({ engines, limit: 3 }), { evict: ["old", "recent"] });
  assert.deepEqual(roomFor({ engines, limit: 2 }), { full: true, busy: 1 });
});

test("when capacity is exhausted, busy or visible engines stay in place", () => {
  const engines = [slot("a", 1, { idle: false }), slot("b", 2, { viewed: true })];
  assert.deepEqual(roomFor({ engines, limit: 2 }), { full: true, busy: 1 });
});

test("all adapter stubs fail explicitly, including async operations", async () => {
  const reason = /unavailable in Showcase Edition/;
  for (const port of [files, timeline, draftPorts.drafts]) {
    for (const method of Object.values(port)) assert.throws(method, reason);
  }
  assert.throws(draftPorts.workflows.write, reason);
  await assert.rejects(draftPorts.workflows.clean, reason);
  for (const port of [connector, runtime]) {
    for (const method of Object.values(port)) await assert.rejects(method, reason);
  }
});
