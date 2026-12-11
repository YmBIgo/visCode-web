import { Box, Chip, Stack, TextField, Typography } from "@mui/material";
import type { ReactFlowInstance } from "@xyflow/react";
import { useMemo, useState } from "react";
import type { Tree } from "../types/tree";
import { isChangedNode, type TreeNode } from "../utils/treeToFlow";

type Props = {
  tree: Tree;
  shas: readonly string[];
  selectedNodeId?: string;
  flow: ReactFlowInstance<TreeNode> | null;
};

export default function RelatedNodes({ tree, shas, selectedNodeId, flow }: Props) {
  const [nodeQuery, setNodeQuery] = useState("");
  const changedNodes = useMemo(() => {
    const nodes: Tree[] = [];

    function visit(node: Tree) {
      if (isChangedNode(node, shas)) nodes.push(node);
      node.children.forEach(visit);
    }

    visit(tree);
    return nodes;
  }, [tree, shas]);
  const blueNodes = changedNodes.filter((node) => node.id !== selectedNodeId);
  const keyword = nodeQuery.trim().toLowerCase();
  const matchingNodes = blueNodes.filter((node) => node.name.toLowerCase().includes(keyword));

  return (
    <Stack role="group" aria-label="対応するノード" sx={{ gap: 1, px: 2.5, py: 1.5, borderBottom: "1px solid #dce3ed" }}>
      <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
        <Typography variant="body2" role="status" sx={{ color: "#455a75" }}>
          対応するノード（{keyword ? `${matchingNodes.length} / ${blueNodes.length}` : blueNodes.length}）
        </Typography>
        <TextField
          label="ノード名で検索"
          type="search"
          size="small"
          value={nodeQuery}
          onChange={(event) => setNodeQuery(event.target.value)}
        />
      </Stack>
      {keyword && matchingNodes.length === 0 && (
        <Typography variant="body2" sx={{ color: "#455a75" }}>一致するノードはありません。</Typography>
      )}
      {matchingNodes.length > 0 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, maxHeight: 100, overflowY: "auto", p: 0.5 }}>
          {matchingNodes.map((node) => (
            <Chip
              key={node.id}
              label={node.name}
              size="small"
              disabled={!flow}
              onClick={() => {
                void flow?.fitView({ nodes: [{ id: node.id }], maxZoom: 1.2, duration: 300 });
              }}
              sx={{ maxWidth: "100%", bgcolor: "#e0f2fe", color: "#1d4ed8" }}
            />
          ))}
        </Box>
      )}
    </Stack>
  );
}
