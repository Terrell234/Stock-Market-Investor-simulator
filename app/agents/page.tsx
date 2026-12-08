import { AIResearchWorkflow } from "./ai-research-workflow";
import { WorkspaceNavigation } from "../workspace-navigation";

export default function AIResearchPage() {
  return (
    <div className="market-app">
      <WorkspaceNavigation active="agents" />
      <main className="market-content ai-research-content">
        <AIResearchWorkflow />
      </main>
    </div>
  );
}
