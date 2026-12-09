import {
  Handle,
  Position,
  type NodeProps,
} from "@xyflow/react";
import type { TreeNode } from "../utils/treeToFlow";

export default function CustomTreeNode({
  data,
  selected,
  sourcePosition = Position.Bottom,
  targetPosition = Position.Top,
}: NodeProps<TreeNode>) {
  const colors = selected
    ? { border: "2px solid #dc2626", background: "#fee2e2" }
    : data.changedInSection
      ? { border: "2px solid #2563eb", background: "#e0f2fe" }
      : { border: "1px solid #ccc", background: "#fff" };

  return (
    <div
      style={{
        width: 240,
        height: 120,
        boxSizing: "border-box",
        padding: 12,
        ...colors,
        borderRadius: 8,
        color: "#222",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <Handle
        type="target"
        position={targetPosition}
      />

      <div style={{ fontWeight: "bold" }}>
        {data.name}
      </div>

      <div
        style={{
          fontSize: 12,
          color: "#666",
          flex: 1,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {data.description}
      </div>

      <div style={{ fontSize: 11, color: "#888" }}>
        Files: {data.files.length}
        {" | "}
        SHAs: {data.shas.length}
      </div>

      <Handle
        type="source"
        position={sourcePosition}
      />
    </div>
  );
}