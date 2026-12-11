"use client";

import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type ReactFlowInstance,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import type { Tree } from "../types/tree";
import { treeToFlow, type TreeNode } from "../utils/treeToFlow";
import CustomTreeNode from "./CustomTreeNode";

const nodeTypes = {
  tree: CustomTreeNode,
};

type Props = {
  tree: Tree;
  shas: string[];
  selectedNodeId?: string;
  onInit?: (instance: ReactFlowInstance<TreeNode>) => void;
  onClickNode: (data: Omit<Tree, "children">) => void;
};

export default function TreeFlow({ tree, shas, selectedNodeId, onInit, onClickNode }: Props) {
  const { nodes, edges } = useMemo(
    () => treeToFlow(tree, "LR", shas),
    [tree, shas]
  );
  const displayNodes = useMemo(
    () => nodes.map((node) => ({ ...node, selected: node.id === selectedNodeId })),
    [nodes, selectedNodeId]
  );

  return (
    <div style={{ width: "100%", height: "80vh" }}>
      <ReactFlow<TreeNode>
        nodes={displayNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        fitView
        onInit={onInit}
        onNodeClick={(_, node) => onClickNode(node.data)}
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
