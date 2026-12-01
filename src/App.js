import React from "react";
import Home from "./components/home/index";
import { useRecordVisitor } from "./hooks/useRecordVisitor";

function App() {
  useRecordVisitor();
  return <Home />;
}

export default App
