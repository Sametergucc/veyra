import { DemoAccount } from "@/components/demo-experience";
import { DashboardOverview } from "@/components/dashboard";
import { StatusPanel } from "@/components/settings";

export default function Dashboard() {
  return (
    <div className="dashboard-page">
      <header className="dashboard-page-heading">
        <div>
          <h1>Dashboard</h1>
          <p className="page-intro">Live prediction prices, perpetual snapshots and account state from the selected mode.</p>
        </div>
      </header>
      <div className="dashboard-frame">
        <DemoAccount /><DashboardOverview />
        <details className="integration-accordion">
          <summary><span>Runtime checks</span><span>RPC · PREDICT · Velocity</span></summary>
          <StatusPanel />
        </details>
      </div>
    </div>
  );
}

