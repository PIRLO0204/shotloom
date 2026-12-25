// No external calls, process launch, storage access or implicit success.
/** @returns {never} */
function unavailable() {
  throw new Error("Operation unavailable in Showcase Edition");
}

/** @returns {Promise<never>} */
async function rejectOperation() {
  return unavailable();
}

/** @type {import("../inside/preview/ports.mjs").PreviewFiles} */
export const files = { realpath: unavailable, stat: unavailable, readHead: unavailable };

/** @type {import("../inside/editing/ports.mjs").TimelineStore} */
export const timeline = { get: unavailable, exclusive: unavailable, put: unavailable };

/** @type {import("../inside/workflows/ports.mjs").WorkflowDraftPorts} */
export const draftPorts = {
  drafts: { list: unavailable, readWorkflowJson: unavailable },
  workflows: { clean: rejectOperation, write: unavailable }
};

export const connector = { run: rejectOperation, resume: rejectOperation };
export const runtime = {
  startLoop: rejectOperation,
  authorize: rejectOperation,
  executePrivileged: rejectOperation,
  publish: rejectOperation
};
