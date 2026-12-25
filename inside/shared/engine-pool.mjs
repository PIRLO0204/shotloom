/**
 * @typedef {{id: string, running: boolean, idle: boolean, viewed: boolean, lastUsed: number}} Slot
 */

/**
 * Return a proposed eviction list, without touching running engines.
 * @param {{engines: Slot[], limit: number}} input
 * @returns {{evict: string[]} | {full: true, busy: number}}
 */
export function roomFor({ engines, limit }) {
  const capacity = Math.max(1, Math.floor(Number(limit) || 1));
  const active = engines.filter(slot => slot.running);
  const needed = active.length + 1 - capacity;
  if (needed <= 0) return { evict: [] };

  const candidates = active.filter(slot => slot.idle && !slot.viewed);
  if (candidates.length < needed) {
    const busy = active.filter(slot => !slot.idle).length;
    return { full: true, busy };
  }

  // Stable ties match removing the last item from a newest-first list.
  candidates.reverse().sort((a, b) => a.lastUsed - b.lastUsed);
  return { evict: candidates.slice(0, needed).map(slot => slot.id) };
}
