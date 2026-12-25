/**
 * @typedef {object} TimelineStore
 * @property {() => object} get Return an empty draft when the timeline does not exist.
 * @property {<T>(update: () => T) => T} exclusive Serialize read-modify-write operations.
 * @property {(timeline: object) => void} put Replace the draft atomically.
 */
export {};
