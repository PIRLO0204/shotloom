/**
 * @typedef {object} PreviewFiles
 * @property {(abs: string) => string | null} realpath Resolve links before checking containment.
 * @property {(abs: string) => {file: boolean, size: number} | null} stat
 * @property {(abs: string, maxBytes: number) => Uint8Array} readHead
 *
 * @typedef {{files: PreviewFiles, project: string, root: string}} PreviewPorts
 */
export {};
