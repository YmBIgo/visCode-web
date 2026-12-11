import dagre from "@dagrejs/dagre";
import {
  type Node,
  type Edge,
  Position,
} from "@xyflow/react";
import type { Tree } from "../types/tree";

export type TreeNode = Node<
  Omit<Tree, "children"> & { changedInSection: boolean },
  "tree"
>;

const NODE_WIDTH = 240;
const NODE_HEIGHT = 120;

export function isChangedNode(node: Tree, shas: readonly string[]) {
  return shas.some((sha) => {
    return node.shas.includes(sha) && node.children.length === 0;
  });
}

export function treeToFlow(
  tree: Tree,
  direction: "TB" | "LR" = "TB",
  shas: string[] = []
): {
  nodes: TreeNode[];
  edges: Edge[];
} {
  const nodes: TreeNode[] = [];
  const edges: Edge[] = [];

  const graph = new dagre.graphlib.Graph();

  graph.setDefaultEdgeLabel(() => ({}));

  graph.setGraph({
    rankdir: direction,
    nodesep: 40,
    ranksep: 80,
  });

  function traverse(tree: Tree, parentId?: string) {
    const { children, ...data } = tree;

    nodes.push({
      id: tree.id,
      type: "tree",
      data: { ...data, changedInSection: isChangedNode(tree, shas) },
      position: { x: 0, y: 0 },
    });

    graph.setNode(tree.id, {
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    });

    if (parentId !== undefined) {
      edges.push({
        id: JSON.stringify([parentId, tree.id]),
        source: parentId,
        target: tree.id,
        type: "smoothstep",
      });

      graph.setEdge(parentId, tree.id);
    }

    children.forEach((child) => {
      traverse(child, tree.id);
    });
  }

  traverse(tree);

  dagre.layout(graph);

  const isHorizontal = direction === "LR";

  const layoutedNodes = nodes.map((node) => {
    const position = graph.node(node.id);

    return {
      ...node,
      sourcePosition: isHorizontal
        ? Position.Right
        : Position.Bottom,
      targetPosition: isHorizontal
        ? Position.Left
        : Position.Top,
      position: {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      },
    };
  });

  return {
    nodes: layoutedNodes,
    edges,
  };
}
