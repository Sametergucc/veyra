export function VeyraLogo() {
  return <span className="veyra-signature">
    <svg width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#762d28"/>
      <path className="veyra-left" fill="#fff2d8" d="M8 19h13l10 20-6 12z"/>
      <g className="veyra-right">
        <path fill="#fff2d8" d="M29 34l12-20h15L35 48z"/>
        <path fill="#e6a86f" d="m26 53 6-11 3 6-3 5z"/>
      </g>
    </svg>
    <span>Veyra</span>
  </span>;
}
