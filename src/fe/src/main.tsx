import { normalizeEntryUrl } from "./app/entryRoute";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import { FormValidation } from "./shared/ui/Feedback";
import "./styles/Feedback.css";
import "./styles/styles.css";
import "./styles/School.css";
import "./styles/Workspace.css";
import "./styles/TaskWorkspace.css";
import "./styles/Refinement.css";
import "./styles/StageOne.css";
import "./styles/FocusStudy.css";
import "./styles/SchoolManagement.css";
import { enablePrototype } from "./preview/prototype";
const entryUrl = normalizeEntryUrl(location.href);
if (entryUrl !== location.pathname + location.search + location.hash)
  history.replaceState(null, "", entryUrl);
if (new URLSearchParams(location.search).get("preview") === "1")
  enablePrototype();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <FormValidation />
    <App />
  </React.StrictMode>,
);
