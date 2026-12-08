"use client";
import { useState } from "react";
import { SettingsPanel } from "./settings";
import { RiskSettings } from "./risk-settings";

const sections = ["Account and wallet", "Risk limits", "Connection status"] as const;

export function SettingsDesk() {
  const [section, setSection] = useState(0);
  return <div className="settings-desk" data-section={section}>
    <nav aria-label="Settings sections">{sections.map((title, index) =>
      <button key={title} aria-pressed={index === section} onClick={() => setSection(index)}>{title}</button>
    )}</nav>
    <div className="settings-content"><SettingsPanel />{section === 1 && <RiskSettings expanded />}</div>
  </div>;
}
