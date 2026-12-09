import { Box, Button, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link } from "react-router";
import type { GroupResult } from "../types/group";

type Props = {
  groups: GroupResult[];
};

export default function Steps({ groups }: Props) {
  const [query, setQuery] = useState("");
  const terms = query.normalize("NFKC").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matchingGroups = groups
    .map((group, index) => ({ group, index }))
    .filter(({ group }) => {
      const searchableText = `${group.name} ${group.description}`.normalize("NFKC").toLowerCase();
      return terms.every((term) => searchableText.includes(term));
    });

  const firstCommit = Math.min(...groups.map(({ startIndex }) => startIndex));
  const lastCommit = Math.max(...groups.map(({ endIndex }) => endIndex));
  const historyLength = lastCommit - firstCommit + 1;

  return (
    <Box
      component="main"
      sx={{ bgcolor: "#eef2f7", color: "#15243b", colorScheme: "light", minHeight: "85vh", textAlign: "left", p: { xs: 2, sm: 3 } }}
    >
      <Stack spacing={2.5} sx={{ maxWidth: 1200, mx: "auto" }}>
        <Box component="header" sx={{ bgcolor: "#132641", color: "#fff", borderRadius: 3, p: { xs: 2.5, sm: 3.5 } }}>
          <Stack spacing={1}>
            <Typography variant="body2" sx={{ color: "#bfdbfe", fontFamily: "monospace" }}>
              mysqljs/mysql
              <Button
                href="https://github.com/mysqljs/mysql"
                target="_blank"
                rel="noopener noreferrer"
                variant="contained"
                size="small"
                color="inherit"
                sx={{
                  color: "black",
                  marginLeft: "10px"
                }}
              >
                Githubレポジトリを見る
              </Button>
            </Typography>
            <Typography component="h2" sx={{ color: "inherit", fontWeight: 750, fontSize: { xs: "1.5rem", md: "2rem" } }}>
              開発の変遷
            </Typography>
            {groups.length > 0 && (
              <Typography variant="body2" sx={{ color: "#d8e5f4" }}>
                {groups.length} 区間 · コミット #{firstCommit}–#{lastCommit}
              </Typography>
            )}
          </Stack>
        </Box>

        {groups.length > 0 && (
          <Stack role="search" aria-label="開発区間" spacing={1} sx={{ bgcolor: "#fff", border: "1px solid #dce3ed", borderRadius: 3, p: 2 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <TextField
                label="区間名・説明で検索"
                type="search"
                size="small"
                fullWidth
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <Button onClick={() => setQuery("")} sx={{ flexShrink: 0 }}>クリア</Button>
              )}
            </Stack>
            {terms.length > 0 && (
              <Typography variant="body2" role="status" sx={{ color: "#455a75" }}>
                {matchingGroups.length === 0
                  ? "検索条件に一致する区間がありません。"
                  : `${groups.length} 区間中 ${matchingGroups.length} 区間が一致`}
              </Typography>
            )}
          </Stack>
        )}

        {matchingGroups.length > 0 && (
          <Box sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
            gap: 2,
          }}>
            {matchingGroups.map(({ group, index }) => {
              const start = 100 * (group.startIndex - firstCommit) / historyLength;
              const width = 100 * (group.endIndex - group.startIndex + 1) / historyLength;

              return (
                <Box
                  key={group.id || index}
                  component={Link}
                  to={`/steps/${index}`}
                  aria-labelledby={`group-title-${index}`}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) auto",
                    gridTemplateRows: "1fr auto",
                    gap: 1.5,
                    p: { xs: 2, sm: 2.5 },
                    color: "inherit",
                    textDecoration: "none",
                    bgcolor: "#fff",
                    border: "1px solid #dce3ed",
                    borderRadius: 3,
                    "&:hover": { borderColor: "#2563eb", bgcolor: "#f8faff" },
                    "&:focus-visible": { outline: "2px solid #2563eb", outlineOffset: 2 },
                  }}
                >
                  <Stack spacing={0.75} sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ color: "#455a75", fontWeight: 700 }}>
                      区間 {index + 1}
                    </Typography>
                    <Typography component="h3" id={`group-title-${index}`} sx={{ fontWeight: 750, fontSize: "1.125rem", overflowWrap: "anywhere" }}>
                      {group.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#455a75", lineHeight: 1.75, overflowWrap: "anywhere" }}>
                      {group.description}
                    </Typography>
                  </Stack>
                  <Stack spacing={0.75} sx={{ gridColumn: "1 / -1", gridRow: 2 }}>
                    <Typography variant="body2" sx={{ color: "#455a75", fontVariantNumeric: "tabular-nums" }}>
                      #{group.startIndex}–#{group.endIndex} · {group.children.length} コミット
                    </Typography>
                    <Box aria-hidden="true" sx={{ position: "relative", height: 8, bgcolor: "#e4ebf5", borderRadius: 1, overflow: "hidden" }}>
                      <Box sx={{ position: "absolute", insetBlock: 0, left: `${start}%`, width: `${width}%`, minWidth: 2, bgcolor: "#2563eb", borderRadius: 1 }} />
                    </Box>
                  </Stack>
                  <Box component="span" aria-hidden="true" sx={{ gridColumn: 2, gridRow: 1, color: "#2563eb", fontSize: "1.25rem" }}>
                    →
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
        {groups.length === 0 && (
          <Typography role="status" sx={{ p: 2, color: "#455a75" }}>表示できる開発区間がありません。</Typography>
        )}
      </Stack>
    </Box>
  );
}
