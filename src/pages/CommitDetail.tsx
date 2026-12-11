import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import type { ReactFlowInstance } from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { convertToTree, type Tree } from "../types/tree";
import TreeFlow from "../components/TreeFlow";
import RelatedNodes from "../components/RelatedNodes";
import type { GroupResult } from "../types/group";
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

const emptyShas: string[] = [];

function CommitSnapshot({ groups, commitId }: Props & { commitId: number | null }) {
  const commitIndex = commitId;
  const [commitDetail, setCommitDetail] = useState<Tree | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Omit<Tree, "children"> | null>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<TreeNode> | null>(null);
  const [commitOrder, setCommitOrder] = useState<string[]>([]);
  const groupIndex = groups.findIndex(({ startIndex, endIndex }) =>
    commitIndex !== null && startIndex <= commitIndex && commitIndex <= endIndex
  );
  const currentCommit = commitIndex !== null ? commitOrder[commitIndex] : undefined;
  const shas = useMemo(() => currentCommit ? [currentCommit] : emptyShas, [currentCommit]);
  const relatedShas = commitId !== null
    ?
    [commitOrder[commitId]]
    :
    emptyShas
  const group = groups[commitIndex !== null ? groupIndex : -1];

  const relatedCommits = [...new Set(group?.children)]
    .filter((sha) => {
      return selected?.shas.includes(sha);
    })
    .map((sha) => ({ sha, index: commitOrder.findIndex((s) => s === sha) }))
    .sort((a, b) => (a.index ?? Number.MAX_SAFE_INTEGER) - (b.index ?? Number.MAX_SAFE_INTEGER));

  useEffect(() => {
    if (commitIndex === null) return;
    const controller = new AbortController();

    async function fetchCommitDetail() {
      try {
        const response = await fetch(`/mysqljs/functionGraph_${commitIndex}.json`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const tree = convertToTree(await response.json());
        if (!controller.signal.aborted) setCommitDetail(tree);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void fetchCommitDetail();
    return () => controller.abort();
  }, [commitIndex]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCommitOrder() {
      try {
        const response = await fetch("/mysqljs/commits.json", { signal: controller.signal });
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every((sha): sha is string => typeof sha === "string")) return;
        if (!controller.signal.aborted) {
          setCommitOrder(data.map((sha) => sha));
        }
      } catch {
        // The commit links remain available in group order.
      }
    }

    void loadCommitOrder();
    return () => controller.abort();
  }, []);
  return (
    <Box component="main" sx={{ bgcolor: "#eef2f7", color: "#15243b", colorScheme: "light", minHeight: "85vh", textAlign: "left", p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2} sx={{ maxWidth: 1560, mx: "auto" }}>
        <Box component="nav" aria-label="コミット詳細のナビゲーション">
          <Button component={Link} to={group ? `/steps/${groupIndex}` : "/steps"}>
            ‹ {group ? "区間の詳細へ" : "開発区間の一覧へ"}
          </Button>
        </Box>
        <Box component="header" sx={{ bgcolor: "#132641", color: "#fff", borderRadius: 3, p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={1}>
            <Typography variant="body2" sx={{ color: "#bfdbfe", fontFamily: "monospace" }}>mysqljs/mysql</Typography>
            <Typography component="h2" sx={{ color: "inherit", fontWeight: 750, fontSize: { xs: "1.35rem", md: "1.75rem" } }}>
              {commitIndex === null ? "コミット詳細" : `コミット #${commitIndex}`}
              {"　"}
              <a
                href={`https://github.com/mysqljs/mysql/commit/${currentCommit ?? ""}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "white" }}
              >
                {currentCommit?.slice(0, 7) ?? ""}
              </a>
            </Typography>
            {group && (
              <Typography variant="body2" sx={{ color: "#d8e5f4" }}>{group.name}</Typography>
            )}
          </Stack>
        </Box>

        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(270px, 320px)" } }}>
          <Box component="section" aria-labelledby="commit-tree-heading" sx={panel}>
            <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2.5, py: 1.75, borderBottom: "1px solid #dce3ed" }}>
              <Typography component="h3" id="commit-tree-heading" sx={{ fontWeight: 700 }}>機能状態木</Typography>
              {currentCommit && (
                <Typography variant="body2" sx={{ color: "#455a75" }}>
                  <Box component="span" aria-hidden="true" sx={{ color: "#2563eb", mr: 0.75 }}>●</Box>
                  このコミットで変更された機能
                </Typography>
              )}
            </Stack>
            {commitDetail && currentCommit && (
              <RelatedNodes tree={commitDetail} shas={relatedShas} selectedNodeId={selected?.id} flow={flow} />
            )}
            {commitDetail ? (
              <Box sx={{ bgcolor: "#f8faff", "& > div": { minHeight: 320, maxHeight: { xs: "55vh", md: "65vh" } } }}>
                <TreeFlow
                  tree={commitDetail}
                  shas={shas}
                  selectedNodeId={selected?.id}
                  onInit={setFlow}
                  onClickNode={setSelected}
                />
              </Box>
            ) : (
              <Stack spacing={2} sx={{ bgcolor: "#f8faff", minHeight: 320, alignItems: "center", justifyContent: "center", p: 2 }}>
                {commitIndex === null || failed ? (
                  <Alert severity="error">
                    {commitIndex === null ? "コミット番号が無効です。" : "機能状態木を読み込めませんでした。"}
                  </Alert>
                ) : (
                  <>
                    <CircularProgress size={24} aria-label="読み込み中" />
                    <Typography variant="body2" role="status">機能状態木を読み込み中…</Typography>
                  </>
                )}
              </Stack>
            )}
          </Box>

          <Box component="aside" aria-labelledby="commit-detail-heading" sx={{ ...panel, alignSelf: "start", p: 2.5 }}>
            <Typography component="h3" id="commit-detail-heading" sx={{ fontWeight: 700, mb: 2 }}>
              機能の詳細
            </Typography>
            {selected ? (
              <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
                <Typography component="h4" sx={{ fontWeight: 700 }}>{selected.name}</Typography>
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
      </Stack>
    </Box>
  );
}

export default function CommitDetail({ groups }: Props) {
  const { commitId } = useParams<{ commitId: string }>();
  const index = commitId && /^\d+$/.test(commitId) ? Number(commitId) : NaN;
  const commitIndex = Number.isSafeInteger(index) ? index : null;
  return <CommitSnapshot key={commitId} groups={groups} commitId={commitIndex} />;
}
