import { Link, Route, Routes } from "react-router"
import Step from "./pages/Step"
import Steps from "./pages/Steps"
import { useEffect, useState } from "react"
import { convertToGroupResult, type GroupResult } from "./types/group"
import CommitDetail from "./pages/CommitDetail"

function App() {
  const [groups, setGroups] = useState<GroupResult[]>([])
  useEffect(() => {
    async function fetchData() {
      // Your async code here
      const res = await fetch("/mysqljs/groups_248.json");
      const data = await res.json();
      if (!Array.isArray(data)) {
        console.error("Invalid data format");
        return;
      }
      const groupsData = data.map(convertToGroupResult);
      setGroups(groupsData);
    }
    fetchData()
  }, [])
  return (
    <div>
      <h1 style={{
        backgroundColor: "#f0f0f0",
        padding: "20px",
        textAlign: "center",
        borderBottom: "1px solid #ccc",
        margin: 0
      }}>
        <Link
          to="/steps"
          style={{ color: "inherit", textDecoration: "none" }}
        >
          mysqljs/mysqlのgitログの分析
        </Link>
      </h1>
      <Routes>
        <Route path="/steps" element={
          <Steps groups={groups} />
        } />
        <Route path="/steps/:stepId" element={
          <Step groups={groups} />
        } />
        <Route path="/commits/:commitId" element={
          <CommitDetail groups={groups} />
        } />
      </Routes>
    </div>
  )
}

export default App
