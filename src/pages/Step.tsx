import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import type { ReactFlowInstance } from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import RelatedNodes from "../components/RelatedNodes";
import TreeFlow from "../components/TreeFlow";
import type { GroupResult } from "../types/group";
import { convertToTree, type Tree } from "../types/tree";
import type { TreeNode } from "../utils/treeToFlow";

type Props = {
  groups: GroupResult[];
};

const panel = {
  minWidth: 0,
  border: "1px solid #dce3ed",
  borderRadius: 3,
  bgcolor: "#fff",
  overflow: "hidden",
};

function findNodePath(tree: Tree, nodeId: string): Tree[] | undefined {
  if (tree.id === nodeId) return [tree];

  for (const child of tree.children) {
    const path = findNodePath(child, nodeId);
    if (path) return [tree, ...path];
  }
}

function Snapshot({ group, commitIndex, commitOrder, isStart }: {
  group: GroupResult;
  commitIndex: number;
  commitOrder: ReadonlyMap<string, number>;
  isStart: boolean;
}) {
  const [tree, setTree] = useState<Tree | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Omit<Tree, "children"> | null>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<TreeNode> | null>(null);
  const shas = useMemo(() => isStart ? group.children.slice(0, 1) : group.children, [group.children, isStart]);
  const selectedPath = tree && selected ? findNodePath(tree, selected.id) : undefined;

  useEffect(() => {
    const controller = new AbortController();

    async function loadTree() {
      try {
        const response = await fetch(`/mysqljs/functionGraph_${commitIndex}.json`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const graph = convertToTree(await response.json());
        if (!controller.signal.aborted) setTree(graph);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void loadTree();
    return () => controller.abort();
  }, [commitIndex]);

  const relatedCommits = [...new Set(group.children)]
    .filter((sha) => {
      return selected?.shas.includes(sha)}
    )
    .map((sha) => ({ sha, index: commitOrder.get(sha) }))
    .sort((a, b) => (a.index ?? Number.MAX_SAFE_INTEGER) - (b.index ?? Number.MAX_SAFE_INTEGER));

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(270px, 320px)" } }}>
      <Box component="section" aria-labelledby="tree-heading" sx={panel}>
        <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2.5, py: 1.75, borderBottom: "1px solid #dce3ed" }}>
          <Typography component="h3" id="tree-heading" sx={{ fontWeight: 700 }}>
            機能状態木 · コミット #{commitIndex}
          </Typography>
          <Typography variant="body2" sx={{ color: "#455a75" }}>
            <Box component="span" sx={{ color: "#2563eb", mr: 0.75 }} aria-hidden="true">●</Box>
            区間内で変更された機能
          </Typography>
        </Stack>
        {tree && <RelatedNodes tree={tree} shas={shas} selectedNodeId={selected?.id} flow={flow} />}
        <Box sx={{
          bgcolor: "#f8faff",
          "& > div:first-of-type": { minHeight: 320, maxHeight: { xs: "55vh", md: "65vh" } },
        }}>
          {tree ? (
            <TreeFlow
              tree={tree}
              shas={shas}
              selectedNodeId={selected?.id}
              onInit={setFlow}
              onClickNode={setSelected}
            />
          ) : (
            <Stack spacing={2} sx={{ alignItems: "center", justifyContent: "center", height: { xs: "55vh", md: "65vh" }, boxSizing: "border-box", p: 2 }}>
              {failed ? (
                <Alert severity="error">コミット #{commitIndex} の機能状態木を読み込めませんでした。</Alert>
              ) : (
                <>
                  <CircularProgress size={24} aria-label="読み込み中" />
                  <Typography variant="body2" role="status">機能状態木を読み込み中…</Typography>
                </>
              )}
            </Stack>
          )}
        </Box>
      </Box>

      <Box component="aside" aria-labelledby="detail-heading" sx={{ ...panel, alignSelf: "start", p: 2.5 }}>
        <Typography component="h3" id="detail-heading" sx={{ fontWeight: 700, mb: 2 }}>
          機能の詳細
        </Typography>
        {selected ? (
          <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
            <Typography component="h4" sx={{ fontWeight: 700 }}>{selected.name}</Typography>
            {selectedPath && (
              <Box component="section" aria-labelledby="node-path-heading">
                <Typography component="h5" variant="body2" id="node-path-heading" sx={{ fontWeight: 700, mb: 1 }}>
                  ルートからの経路
                </Typography>
                <Box component="ol" sx={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 0.75,
                  listStyle: "none",
                  p: 0,
                  m: 0,
                }}>
                  {selectedPath.map((node, index) => (
                    <Box component="li" key={node.id} sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
                      {index > 0 && <Box component="span" aria-hidden="true" sx={{ color: "#64748b" }}>→</Box>}
                      <Typography component="span" variant="body2" aria-current={node.id === selected.id ? "true" : undefined} sx={{
                        bgcolor: node.id === selected.id ? "#fee2e2" : "#eef2f7",
                        color: node.id === selected.id ? "#991b1b" : "#455a75",
                        borderRadius: 1,
                        px: 0.75,
                        py: 0.25,
                        minWidth: 0,
                      }}>
                        {node.name}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
            <Typography variant="body2" sx={{ color: "#455a75", lineHeight: 1.8 }}>{selected.description}</Typography>
            <Box sx={{ borderTop: "1px solid #dce3ed", pt: 2 }}>
              <Typography component="h5" variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
                区間内の関連コミットの流れ
              </Typography>
              {relatedCommits.length === 0 ? (
                <Typography variant="body2" sx={{ color: "#455a75" }}>関連コミットはありません。</Typography>
              ) : (
                <Box component="ol" sx={{ listStyle: "none", p: 0, m: 0, ml: 0.5 }}>
                  {relatedCommits.map(({ sha, index }) => (
                    <Box component="li" key={sha} sx={{
                      position: "relative",
                      borderLeft: "2px solid #dce3ed",
                      pl: 2,
                      pb: 1.5,
                      "&:last-child": { borderColor: "transparent", pb: 0 },
                      "&::before": {
                        content: '""',
                        position: "absolute",
                        left: -5,
                        top: 7,
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: "#2563eb",
                      },
                    }}>
                      {index !== undefined && (
                        <Typography variant="caption" component="div" sx={{ color: "#455a75", fontVariantNumeric: "tabular-nums" }}>
                          コミット #{index}
                        </Typography>
                      )}
                      <Box component="a" href={`https://github.com/mysqljs/mysql/commit/${sha}`} target="_blank" rel="noopener noreferrer" aria-label={`GitHub でコミット ${sha} を開く`} sx={{ color: "#1d4ed8", fontFamily: "monospace", fontSize: "0.9rem" }}>
                        {sha.slice(0, 12)} ↗
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </Stack>
        ) : (
          <Typography variant="body2" sx={{ color: "#455a75", lineHeight: 1.8 }}>
            機能状態木のノードを選ぶと、説明と関連コミットが表示されます。
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export default function Step({ groups }: Props) {
  const { stepId } = useParams<{ stepId: string }>();
  const index = stepId && /^\d+$/.test(stepId) ? Number(stepId) : -1;
  const group = groups[index];
  const [isStart, setIsStart] = useState(true);
  const [commitOrder, setCommitOrder] = useState<ReadonlyMap<string, number> | null>(null);

  const sectionCommits = [...new Set(group?.children)]
    .flatMap((sha) => {
      const commitIndex = commitOrder?.get(sha);
      return commitIndex === undefined ? [] : [{ sha, commitIndex }];
    })
    .sort((a, b) => a.commitIndex - b.commitIndex);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCommitOrder() {
      try {
        const response = await fetch("/mysqljs/commits.json", { signal: controller.signal });
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every((sha): sha is string => typeof sha === "string")) return;
        if (!controller.signal.aborted) {
          setCommitOrder(new Map(data.map((sha, index) => [sha, index])));
        }
      } catch {
        // The graph and its GitHub links remain available.
      } finally {
        if (!controller.signal.aborted) setCommitOrder((order) => order ?? new Map());
      }
    }

    void loadCommitOrder();
    return () => controller.abort();
  }, []);


  return (
    <Box component="main" sx={{ bgcolor: "#eef2f7", color: "#15243b", colorScheme: "light", minHeight: "85vh", textAlign: "left", p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2} sx={{ maxWidth: 1560, mx: "auto" }}>
        <Stack component="nav" aria-label="開発区間の移動" direction="row" sx={{ flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
          {group && index > 0 ? (
            <Button component={Link} to={`/steps/${index - 1}`}>‹ Previous Section</Button>
          ) : (
            <Button disabled>‹ Previous Section</Button>
          )}
          {group && (
            <Typography variant="body2" sx={{ color: "#455a75", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              区間 {index + 1} / {groups.length}
            </Typography>
          )}
          {group && index < groups.length - 1 ? (
            <Button component={Link} to={`/steps/${index + 1}`}>Next Section ›</Button>
          ) : (
            <Button disabled>Next Section ›</Button>
          )}
        </Stack>

        {group ? (
          <>
            <Box component="nav" aria-labelledby="section-commits-heading" sx={{ ...panel, p: 2 }}>
              <Typography component="h2" id="section-commits-heading" variant="subtitle1" sx={{ fontWeight: 700 }}>
                区間内のコミット
              </Typography>
              {sectionCommits.length > 0 ? (
                <Box component="ol" sx={{ display: "flex", gap: 1, overflowX: "auto", listStyle: "none", m: 0, px: 0.5, py: 0.75 }}>
                  {sectionCommits.map(({ sha, commitIndex }, position) => (
                    <Box component="li" key={sha} sx={{ display: "flex", flexShrink: 0, alignItems: "center", gap: 1 }}>
                      {position > 0 && <Box component="span" aria-hidden="true" sx={{ color: "#64748b" }}>→</Box>}
                      <Button
                        component={Link}
                        to={`/commits/${commitIndex}`}
                        variant="outlined"
                        aria-label={`コミット #${commitIndex} ${sha.slice(0, 7)} の詳細`}
                        sx={{ flexDirection: "column", px: 1.5, py: 0.5, borderColor: "#dce3ed", textTransform: "none", color: "#1d4ed8", "&:focus-visible": { outline: "2px solid #2563eb" } }}
                      >
                        #{commitIndex}
                        <Box component="span" sx={{ color: "#455a75", fontFamily: "monospace", fontSize: "0.75rem" }}>
                          {sha.slice(0, 7)}
                        </Box>
                      </Button>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" sx={{ color: "#455a75" }}>
                  {commitOrder === null ? "コミットを読み込み中…" : "開けるコミット詳細はありません。"}
                </Typography>
              )}
            </Box>
            <Box component="section" aria-labelledby="section-heading" sx={{
              borderRadius: 3,
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: "#132641",
              color: "#fff",
              display: "flex",
              flexDirection: { xs: "column", lg: "row" },
              justifyContent: "space-between",
              alignItems: { lg: "center" },
              gap: 2.5,
            }}>
              <Stack spacing={1} sx={{ maxWidth: "75ch" }}>
                <Typography variant="body2" sx={{ color: "#bfdbfe", fontFamily: "monospace" }}>mysqljs/mysql</Typography>
                <Typography component="h2" id="section-heading" sx={{ color: "inherit", fontWeight: 750, fontSize: { xs: "1.35rem", md: "1.75rem" } }}>
                  {group.name}
                </Typography>
                <Typography variant="body2" sx={{ color: "#d8e5f4", lineHeight: 1.8 }}>{group.description}</Typography>
              </Stack>
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }} role="group" aria-label="表示するコミット">
                {[
                  { start: true, label: "Start", commit: group.startIndex },
                  { start: false, label: "End", commit: group.endIndex },
                ].map(({ start, label, commit }) => (
                  <Button
                    key={label}
                    aria-pressed={isStart === start}
                    onClick={() => setIsStart(start)}
                    sx={{
                      px: 2,
                      border: "1px solid #8197b4",
                      textTransform: "none",
                      fontWeight: 700,
                      color: isStart === start ? "#132641" : "#fff",
                      bgcolor: isStart === start ? "#dbeafe" : "transparent",
                      "&:hover": { bgcolor: isStart === start ? "#bfdbfe" : "#294461" },
                    }}
                  >
                    {label} · #{commit}
                  </Button>
                ))}
              </Stack>
            </Box>
            <Snapshot
              key={`${index}-${isStart}`}
              group={group}
              commitOrder={commitOrder ?? new Map()}
              commitIndex={isStart ? group.startIndex : group.endIndex}
              isStart={isStart}
            />
          </>
        ) : groups.length === 0 ? (
          <Alert severity="info" role="status">開発区間を読み込み中…</Alert>
        ) : (
          <Alert severity="warning" action={<Button component={Link} to="/steps/0">最初の区間へ</Button>}>
            指定した開発区間が見つかりません。
          </Alert>
        )}
      </Stack>
    </Box>
  );
}
