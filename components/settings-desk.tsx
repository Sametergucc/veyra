"use client";
import { useState } from "react";
import { SettingsPanel } from "./settings";
import { RiskSettings } from "./risk-settings";

const sections = ["Hesap ve cüzdan", "Risk limitleri", "Bağlantı durumu"] as const;

export function SettingsDesk() {
  const [section, setSection] = useState(0);
  return <div className="settings-desk" data-section={section}>
    <nav aria-label="Ayar bölümleri">{sections.map((title, index) =>
      <button key={title} aria-pressed={index === section} onClick={() => setSection(index)}>{title}</button>
    )}</nav>
    <div className="settings-content"><SettingsPanel />{section === 1 && <RiskSettings expanded />}</div>
  </div>;
}
