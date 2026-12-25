/** Ordered from most restrictive to least restrictive. */
export const PERMISSION_MODES = Object.freeze(["readonly", "review", "ask", "full"]);
export const PROJECT_MODES = Object.freeze(PERMISSION_MODES.slice(0, 3));

/**
 * @param {string} globalMode
 * @param {string | null} [projectMode]
 */
export function effectiveMode(globalMode, projectMode) {
  const base = PERMISSION_MODES.includes(globalMode) ? globalMode : "ask";
  if (!projectMode || !PROJECT_MODES.includes(projectMode)) return base;
  return PERMISSION_MODES.indexOf(projectMode) < PERMISSION_MODES.indexOf(base) ? projectMode : base;
}
