/**
 * @typedef {object} WorkflowDraftPorts
 * @property {{list: () => {id: string}[], readWorkflowJson: (pluginId: string, relPath: string) => object}} drafts
 * @property {{clean: (pluginId: string, workflowId: string, raw: object) => Promise<object>,
 *             write: (pluginId: string, workflowId: string, manifest: object) => void}} workflows
 */
export {};
