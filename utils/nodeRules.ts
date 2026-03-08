// utils/nodeRules.ts
import { Node } from "../types/models";

/**
 * Returns true if assigning `parentId` to `nodeId`
 * would create a circular reference.
 */
export function wouldCreateCycle(
  nodes: Node[],
  nodeId: string,
  parentId: string | null
): boolean {
  if (parentId === null) return false;
  if (parentId === nodeId) return true;

  let current = parentId;

  while (true) {
    const parent = nodes.find(n => n.id === current);
    if (!parent) return false;
    if (parent.parentNodeId === nodeId) return true;
    if (parent.parentNodeId === null) return false;
    current = parent.parentNodeId;
  }
}

/**
 * Validate whether a node can be added safely.
 */
export function canAddNode(
  nodes: Node[],
  parentNodeId: string | null
): boolean {
  if (parentNodeId === null) return true;
  return nodes.some(n => n.id === parentNodeId);
}
