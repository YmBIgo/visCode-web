import { Link, useNavigate, useParams } from "react-router";

import { type GroupResult } from "../types/group"
import { Box, Button } from "@mui/material";
import { useEffect, useState } from "react";
import { convertToTree, type Tree } from "../types/tree";
import TreeFlow from "../components/TreeFlow";

type Props = {
  groups: GroupResult[];
}

const Step: React.FC<Props> = ({
  groups
}) => {
  const {stepId} = useParams<{ stepId: string }>();
  const [tree, setTree] = useState<Tree | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isStart, setIsStart] = useState<boolean>(true);
  const [detailInfo, setDetailInfo] = useState<string>("");
  const [detailName, setDetailName] = useState<string>("");
  const [shas, setShas] = useState<string[]>([]);
  const navigate = useNavigate();
  const currentGroup = groups.find((_,index) => index.toString() === stepId);
  useEffect(() => {
    async function fetchData() {
      // Your async code here
      setDetailInfo("");
      setShas([]);
      setDetailName("");
      setTree(null);
      const stepNumber = parseInt(stepId || "0");
      if (isNaN(stepNumber)) {
        alert("Failed to fetch function graph");
        navigate("/steps")
      } 
      if (stepNumber < 0 || ( groups.length && stepNumber >= groups.length)) {
        alert("Failed to fetch function graph" + stepNumber);
        navigate("/steps");
        return;
      }
      try {
        if (!currentGroup) {
          throw new Error("Current group not found");
        }
        const detailId = isStart ? currentGroup.startIndex : currentGroup.endIndex;
        setLoading(true);
        const res = await fetch(`/mysqljs/functionGraph_${detailId}.json`);
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        console.log("Fetched function graph data:", data);
        const treeData = convertToTree(data);
        setTree(treeData);
      } catch (error) {
        console.error("Failed to fetch function graph:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [currentGroup, isStart]);
  return (
    <Box>
      {loading && <p>Loading...</p>}
      <Box sx={{
        display: "flex",
        justifyContent: "space-between",
        padding: "16px 16px 4px"
      }}>
        <Link to={`/steps/${parseInt(stepId || "0") - 1}`}>
          <Button variant="contained">
          ＜ Previous Section
          </Button>
        </Link>
        <Link to={`/steps/${parseInt(stepId || "0") + 1}`}>
          <Button variant="contained">
          Next Section ＞
          </Button>
        </Link>
      </Box>
      <hr/>
      <Box sx={{
        display: "grid",
        gridTemplateColumns: "1fr 2fr",
        gap: "16px",
        padding: "4px 16px 4px",
        textAlign: "left",
      }}>
        <Box>
        <Box sx={{
          backgroundColor: "#cbf4e1",
          padding: "4px 16px 4px",
          borderRadius: "8px"
        }}>
          <h3>{isStart ? "Start" : "End"} コミット番号 : 
            {isStart ? currentGroup?.startIndex : currentGroup?.endIndex}
            {"　"}
            <Button onClick={() => setIsStart(true)} variant="contained" color="success" size="small">Start</Button>
            {"　"}
            <Button onClick={() => setIsStart(false)} variant="contained" color="success" size="small">End</Button>
          </h3>
          <h3>Name : {currentGroup?.name}</h3>
          <h3>Description</h3>
          <p>{currentGroup?.description}</p>
        </Box>
          { currentGroup &&
            <Box sx={{
              backgroundColor: "#e0f2fe",
              color: "blue",
              padding: "0px 10px 10px",
              borderRadius: "8px"
            }}>
              <h3 style={{paddingTop: "10px"}}>Detail Name : {detailName ?? "No detail name available"}</h3>
              <h3 style={{paddingTop: "3px"}}>Detail Info</h3>
              <p>{detailInfo ?? "No detail info available"}</p>
              <hr/>
              <p>Related Commits</p>
              {shas.length === 0 && <p>No related commits</p>}
              {shas.map((s) => (
                <>
                <a href={`https://github.com/mysqljs/mysql/commit/${s}`} target="_blank" rel="noopener noreferrer" key={s}>{s}</a>
                <br/>
                </>
              ))}
            </Box>
          }
        </Box>
        {tree &&
          <Box sx={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "16px",
            background: "#fff"
          }}>
            <TreeFlow
              tree={tree}
              shas={currentGroup?.children || []}
              onClickNode={(data) => {
                console.log("Node clicked:", data);
                setDetailInfo(data.description);
                setDetailName(data.name);
                setShas(data.shas.filter((d: string) => {
                  return currentGroup?.children.some((child) => child === d)
                }));
              }}
            />
          </Box>
        }
      </Box>
    </Box>
  )
}

export default Step;