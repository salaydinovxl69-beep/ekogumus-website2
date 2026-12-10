/* Детальные двухтонные иконки скрытой QR-страницы (viewBox 32×32).
   Контур — currentColor, мягкая заливка — var(--qi-a), акцент — var(--qi-b).
   Цвета задаются в styles/qr-art.css (.qi) и меняются по контексту/теме. */
import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  coins: (
    <>
      <ellipse className="qi-a" cx="13" cy="24.6" rx="8" ry="3" />
      <path d="M5 24.6v-3c0-1.7 3.6-3 8-3s8 1.3 8 3v3c0 1.7-3.6 3-8 3s-8-1.3-8-3z" />
      <path d="M5 21.6c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      <path className="qi-a" d="M5 18.6v-3c0-1.7 3.6-3 8-3s8 1.3 8 3v3c0 1.7-3.6 3-8 3s-8-1.3-8-3z" />
      <path d="M5 18.6v-3c0-1.7 3.6-3 8-3s8 1.3 8 3v3M5 15.6c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      <g className="qi-coin-fall">
        <ellipse className="qi-b-soft" cx="13" cy="8" rx="6" ry="2.4" />
        <ellipse cx="13" cy="8" rx="6" ry="2.4" />
      </g>
      <path className="qi-b-stroke qi-wide" d="M24.4 16V5.6M21 9l3.4-3.4L27.8 9" />
    </>
  ),
  sun: (
    <>
      <g className="qi-rays">
        <path className="qi-b-stroke" d="M13 2.6v2.6M13 20.8v2.6M2.6 13h2.6M20.8 13h2.6M5.6 5.6l1.8 1.8M18.6 18.6l1.8 1.8M20.4 5.6l-1.8 1.8M7.4 18.6l-1.8 1.8" />
      </g>
      <circle className="qi-b-soft" cx="13" cy="13" r="5.4" />
      <circle cx="13" cy="13" r="5.4" />
      <path className="qi-a" d="M23 17.4a2.4 2.4 0 0 1 4.8 0v6.4a3.6 3.6 0 1 1-4.8 0z" />
      <path d="M23 17.4a2.4 2.4 0 0 1 4.8 0v6.4a3.6 3.6 0 1 1-4.8 0z" />
      <circle className="qi-b-fill" cx="25.4" cy="27" r="1.8" />
      <path className="qi-b-stroke qi-thermo" d="M25.4 25v-6" />
    </>
  ),
  flask: (
    <>
      <path className="qi-a" d="M9.6 20.6 13.6 14h4.8l4 6.6a3.4 3.4 0 0 1-2.9 5.1h-7a3.4 3.4 0 0 1-2.9-5.1z" />
      <path d="M12.6 4h6.8M14 4v8.6L7.7 23.1A3.4 3.4 0 0 0 10.6 28.3h10.8a3.4 3.4 0 0 0 2.9-5.2L18 12.6V4" />
      <path className="qi-thin" d="M18 7.5h1.8M18 10h1.3" />
      <circle className="qi-dot" cx="13.6" cy="21.8" r="1.2" />
      <circle className="qi-dot" cx="17.6" cy="23.6" r="1.6" />
      <circle className="qi-b-fill" cx="16" cy="18.6" r=".9" />
      <path className="qi-hl" d="M11.4 24.8l2.2-3.8" />
    </>
  ),
  drop: (
    <>
      <path className="qi-a" d="M16 3.6c4.6 5.8 7.6 10.1 7.6 13.9a7.6 7.6 0 0 1-15.2 0c0-3.8 3-8.1 7.6-13.9z" />
      <path d="M16 3.6c4.6 5.8 7.6 10.1 7.6 13.9a7.6 7.6 0 0 1-15.2 0c0-3.8 3-8.1 7.6-13.9z" />
      <path className="qi-hl" d="M12.1 18.2a4.2 4.2 0 0 0 3.2 3.7" />
      <path className="qi-b-stroke" d="M16 25.1v3.4M13.2 28.5h5.6" />
      <path className="qi-thin" d="M19.4 12.5c-.9 1.3-1.4 2.4-1.4 3.4" />
    </>
  ),
  calc: (
    <>
      <rect className="qi-a" x="7" y="3.5" width="18" height="25" rx="3.2" />
      <rect x="7" y="3.5" width="18" height="25" rx="3.2" />
      <rect className="qi-screen" x="10" y="6.6" width="12" height="5.4" rx="1.2" />
      <path className="qi-thin" d="M18.6 9.3h1.8" />
      <rect className="qi-key" x="10" y="14.6" width="3.2" height="2.8" rx=".8" />
      <rect className="qi-key" x="14.4" y="14.6" width="3.2" height="2.8" rx=".8" />
      <rect className="qi-b-fill" x="18.8" y="14.6" width="3.2" height="2.8" rx=".8" />
      <rect className="qi-key" x="10" y="19" width="3.2" height="2.8" rx=".8" />
      <rect className="qi-key" x="14.4" y="19" width="3.2" height="2.8" rx=".8" />
      <rect className="qi-b-fill" x="18.8" y="19" width="3.2" height="7.2" rx=".8" />
      <rect className="qi-key" x="10" y="23.4" width="7.6" height="2.8" rx=".8" />
    </>
  ),
  alert: (
    <>
      <path className="qi-a" d="M3.5 22.5h25v5h-25z" />
      <path d="M3.5 22.5h25M3.5 27.5h25" />
      <path className="qi-thin qi-cracks" d="M9 22.5l1.6 2.2-1 2.8M19.5 22.5l-1.2 2.4 1.6 2.6M25 22.5l-1 2" />
      <path className="qi-b-soft" d="M16 3.8 25.3 19H6.7z" />
      <path d="M16 3.8 25.3 19H6.7z" />
      <path d="M16 9.4v4.6" />
      <circle className="qi-dot" cx="16" cy="16.4" r="1" />
    </>
  ),
  molecule: (
    <>
      <path className="qi-thin" d="M16 16 7.6 9.2M16 16l9.2-5.4M16 16l-1 10" />
      <circle className="qi-a" cx="16" cy="16" r="5" />
      <circle cx="16" cy="16" r="5" />
      <circle className="qi-b-fill" cx="7" cy="8.6" r="3.2" />
      <circle className="qi-fill" cx="25.6" cy="10.2" r="3" />
      <circle className="qi-fill2" cx="14.8" cy="27" r="2.6" />
      <circle className="qi-hl-fill" cx="14.4" cy="14.4" r="1.5" />
      <circle className="qi-dot" cx="23.6" cy="22.6" r="1.1" />
      <circle className="qi-dot" cx="5.4" cy="19.6" r=".9" />
    </>
  ),
  factory: (
    <>
      <path className="qi-a" d="M4 27.5V15l6 3.4V15l6 3.4V15l6 3.4V7.5h5V27.5z" />
      <path d="M4 27.5V15l6 3.4V15l6 3.4V15l6 3.4V7.5h5v20H4z" />
      <path className="qi-b-fill" d="M7 21.5h3v2.6H7zM13 21.5h3v2.6h-3zM19 21.5h3v2.6h-3z" />
      <path className="qi-thin" d="M24.5 11v3M24.5 16.5v2" />
      <path className="qi-smoke" d="M24.5 5.2c-1.6-.3-1.9-2.3-.2-2.6 1-.2 1.6.5 2.6.1" />
    </>
  ),
  canister: (
    <>
      <path className="qi-a" d="M8 14.5h16v10.6a2.9 2.9 0 0 1-2.9 2.9H10.9A2.9 2.9 0 0 1 8 25.1z" />
      <path d="M10.6 7.5h8.2l5.2 5.2v12.4a2.9 2.9 0 0 1-2.9 2.9H10.9A2.9 2.9 0 0 1 8 25.1V10.1a2.6 2.6 0 0 1 2.6-2.6z" />
      <path d="M12.4 7.5V5.6a1.6 1.6 0 0 1 1.6-1.6h2.2a1.6 1.6 0 0 1 1.6 1.6v1.9" />
      <rect className="qi-b-fill" x="19.6" y="4.2" width="4.4" height="3.2" rx=".9" />
      <rect className="qi-label" x="10.6" y="16.6" width="10.8" height="6.6" rx="1" />
      <path className="qi-thin" d="M12.6 19h6.8M12.6 21h4.4" />
      <path className="qi-hl" d="M10.6 11v11" />
    </>
  ),
  sprout: (
    <>
      <path className="qi-soil" d="M3.5 21.5c3.6-1.6 7.8-2.3 12.5-2.3s8.9.7 12.5 2.3v6h-25z" />
      <path d="M3.5 21.5c3.6-1.6 7.8-2.3 12.5-2.3s8.9.7 12.5 2.3" />
      <path className="qi-thin" d="M16 19.4v4.2l-2.4 2.6M16 23.6l2.6 2.2M9 24.2h.01M22.6 25h.01M12.4 26.6h.01" />
      <path d="M16 19.4V10.6" />
      <path className="qi-a" d="M16 13.4c-1.2-4.3-4.6-6.4-9.4-6.1.2 4.6 3.8 6.9 9.4 6.1z" />
      <path d="M16 13.4c-1.2-4.3-4.6-6.4-9.4-6.1.2 4.6 3.8 6.9 9.4 6.1zM16 13.4 10.6 9.6" />
      <path className="qi-b-soft" d="M16 11.2c.9-4.3 4-6.8 8.8-7.1.1 4.6-3.3 7.4-8.8 7.1z" />
      <path d="M16 11.2c.9-4.3 4-6.8 8.8-7.1.1 4.6-3.3 7.4-8.8 7.1zM16 11.2l5-4.1" />
    </>
  ),
  tubes: (
    <>
      <path className="qi-a" d="M9.5 16h5v8.5a2.5 2.5 0 0 1-5 0z" />
      <path className="qi-b-soft" d="M17.5 11h5v13.5a2.5 2.5 0 0 1-5 0z" />
      <path d="M9.5 6v18.5a2.5 2.5 0 0 0 5 0V6M17.5 6v18.5a2.5 2.5 0 0 0 5 0V6M8 6h8M16 6h8" />
      <path className="qi-thin" d="M4.5 28.5h23M6 28.5v-3M26 28.5v-3" />
      <circle className="qi-dot" cx="12" cy="20" r=".9" />
      <circle className="qi-dot" cx="20" cy="17" r=".9" />
      <circle className="qi-dot" cx="20.6" cy="21" r=".7" />
    </>
  ),
  bag: (
    <>
      <path className="qi-a" d="M9.6 9.6h12.8l2.6 15.6a2.6 2.6 0 0 1-2.6 3H9.6a2.6 2.6 0 0 1-2.6-3z" />
      <path d="M9.6 9.6h12.8l2.6 15.6a2.6 2.6 0 0 1-2.6 3H9.6a2.6 2.6 0 0 1-2.6-3z" />
      <path d="M11 9.6 9.4 5.4M21 9.6l1.6-4.2M9.4 5.4c2.2 1.2 4.4 1.6 6.6 1.6s4.4-.4 6.6-1.6" />
      <rect className="qi-label" x="11" y="14.6" width="10" height="7.6" rx="1.2" />
      <path className="qi-b-stroke" d="M13.4 18.4c1.6-2 3.8-2 5.2 0" />
      <path className="qi-thin" d="M13.6 20.6h4.8" />
      <circle className="qi-dot" cx="26.6" cy="27" r="1" />
      <circle className="qi-dot" cx="28.4" cy="25.6" r=".7" />
    </>
  ),
  leaf: (
    <>
      <path className="qi-a" d="M6 26C5.4 14 12.6 5.6 27 5c.6 14.6-7.8 21.8-21 21z" />
      <path d="M6 26C5.4 14 12.6 5.6 27 5c.6 14.6-7.8 21.8-21 21z" />
      <path d="M6 26 20.6 11.4" />
      <path className="qi-thin" d="M11 21h6.4M13.8 18.2V12M16.6 15.4h5.6M18 14V8.4" />
      <path className="qi-hl" d="M9.6 21.6c.2-4.8 2.6-8.8 6.8-11.4" />
    </>
  ),
  worm: (
    <>
      <path className="qi-soil" d="M3.5 12.5h25v15h-25z" />
      <path d="M3.5 12.5h25" />
      <path className="qi-worm" d="M6.6 21.4c2.2-3.6 5-3.6 6.6-.6s4.4 3 6.4-.2 4.6-3.4 6.2-.8" />
      <path className="qi-thin" d="M9.4 19.6v1.6M12.4 19.4l-.4 1.6M17.6 22.6l-.2-1.6M20.4 21l.6 1.4" />
      <path className="qi-b-fill" d="M25.6 18.6a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z" />
      <path className="qi-a" d="M8 12.5c.8-2.8 2.4-4.6 5-5.4-.2 2.8-1.6 4.6-5 5.4zM21 12.5c.4-3 2.4-5.2 5.4-6-.2 3.2-2.2 5.4-5.4 6z" />
      <path d="M8 12.5c.8-2.8 2.4-4.6 5-5.4M21 12.5c.4-3 2.4-5.2 5.4-6" />
    </>
  ),
  shield: (
    <>
      <path className="qi-a" d="M16 3.6 26 7.4v7.4c0 6.6-4 11-10 13.6C10 25.8 6 21.4 6 14.8V7.4z" />
      <path d="M16 3.6 26 7.4v7.4c0 6.6-4 11-10 13.6C10 25.8 6 21.4 6 14.8V7.4z" />
      <path className="qi-thin" d="M16 6.8 23 9.5v5.3c0 4.7-2.8 8-7 10" />
      <path className="qi-b-stroke qi-wide" d="M11.4 15.6l3.2 3.2 6.2-6.4" />
    </>
  ),
  barn: (
    <>
      <path className="qi-a" d="M6 27.5V13.4L16 5l10 8.4v14.1z" />
      <path d="M3.5 15.4 16 5l12.5 10.4M6 13.4v14.1h20V13.4" />
      <rect className="qi-b-soft" x="11.6" y="17.6" width="8.8" height="9.9" />
      <path d="M11.6 27.5V17.6h8.8v9.9M11.6 17.6l8.8 9.9M20.4 17.6l-8.8 9.9" />
      <path className="qi-thin" d="M14 12.6h4" />
      <path className="qi-thin" d="M2 29.5h28" />
    </>
  ),
  contract: (
    <>
      <path className="qi-a" d="M7 3.5h12.4L24 8.1V24H7z" />
      <path d="M19.4 3.5H7v24.6h11M19.4 3.5 24 8.1v8.4M19.4 3.5v4.6H24" />
      <path className="qi-thin" d="M10.2 12h9.4M10.2 15.4h9.4M10.2 18.8h5.6" />
      <circle className="qi-b-fill" cx="12.6" cy="24" r="2.2" />
      <path className="qi-b-stroke" d="M11.6 25.8l-.8 2.6 1.8-1 1.8 1-.8-2.6" />
      <path d="M28.4 14.6 20.6 26.6l-2.8 1.4.2-3.2 7.8-12z" />
      <path className="qi-thin" d="M24.2 15.8l2.4 1.6" />
    </>
  ),
  phone: (
    <>
      <path className="qi-a" d="M7.4 4.6h4l2 5.2-2.6 1.8a14.6 14.6 0 0 0 7.6 7.6l1.8-2.6 5.2 2v4a2.6 2.6 0 0 1-2.6 2.6A19.6 19.6 0 0 1 4.8 7.2a2.6 2.6 0 0 1 2.6-2.6z" />
      <path d="M7.4 4.6h4l2 5.2-2.6 1.8a14.6 14.6 0 0 0 7.6 7.6l1.8-2.6 5.2 2v4a2.6 2.6 0 0 1-2.6 2.6A19.6 19.6 0 0 1 4.8 7.2a2.6 2.6 0 0 1 2.6-2.6z" />
      <path className="qi-b-stroke" d="M19.4 4.6a8 8 0 0 1 8 8M19.4 8.6a4 4 0 0 1 4 4" />
    </>
  ),
  telegram: (
    <>
      <path className="qi-a" d="M28 5 3.8 14.4l7.6 2.8 2.8 8.8 4.4-5.4 6.8 5z" />
      <path d="M28 5 3.8 14.4l7.6 2.8 2.8 8.8 4.4-5.4 6.8 5zM11.4 17.2 28 5" />
      <path className="qi-b-stroke" d="M14.2 26l.8-6.4 7.2-8.2" />
    </>
  ),
  mail: (
    <>
      <rect className="qi-a" x="3.5" y="8" width="25" height="18" rx="2.6" />
      <path className="qi-label" d="M8 11.6V5.4h16v6.2L16 17z" />
      <path className="qi-thin" d="M11 8.6h10M11 11h7" />
      <rect x="3.5" y="8" width="25" height="18" rx="2.6" />
      <path d="M4.4 9.4 16 18l11.6-8.6M4.6 25l8.6-8.2M27.4 25l-8.6-8.2" />
    </>
  ),
  pin: (
    <>
      <ellipse className="qi-shadow" cx="16" cy="28" rx="7" ry="1.8" />
      <path className="qi-a" d="M16 28s8.6-7.2 8.6-14a8.6 8.6 0 0 0-17.2 0c0 6.8 8.6 14 8.6 14z" />
      <path d="M16 28s8.6-7.2 8.6-14a8.6 8.6 0 0 0-17.2 0c0 6.8 8.6 14 8.6 14z" />
      <circle className="qi-b-fill" cx="16" cy="13.6" r="3.4" />
      <path className="qi-hl" d="M11 12.4a5.4 5.4 0 0 1 3.4-4.2" />
    </>
  ),
  clock: (
    <>
      <circle className="qi-a" cx="16" cy="16" r="12.4" />
      <circle cx="16" cy="16" r="12.4" />
      <path className="qi-thin" d="M16 5.6v2M16 24.4v2M5.6 16h2M24.4 16h2M8.6 8.6l1.4 1.4M22 22l1.4 1.4M23.4 8.6 22 10M10 22l-1.4 1.4" />
      <path d="M16 10v6.4l4.2 2.6" />
      <circle className="qi-b-fill" cx="16" cy="16.4" r="1.4" />
    </>
  ),
  check: (
    <>
      <circle className="qi-a" cx="16" cy="16" r="12" />
      <path className="qi-wide" d="M10.4 16.4l3.8 3.8 7.6-8" />
    </>
  ),
  trend: (
    <>
      <path className="qi-a" d="M4 25.5 11 17l5 4 8-10v14.5z" />
      <path d="M4 25.5 11 17l5 4 9.6-12" />
      <path className="qi-b-stroke" d="M20.2 8.6h5.6v5.6" />
      <path className="qi-thin" d="M4 28.5h24" />
    </>
  ),
  heart: (
    <>
      <path className="qi-a" d="M16 27s-10.6-6-11.6-13C3.6 8.4 7.4 5 11.2 6c2.2.6 3.6 2.4 4.8 4 1.2-1.6 2.6-3.4 4.8-4 3.8-1 7.6 2.4 6.8 8-1 7-11.6 13-11.6 13z" />
      <path d="M16 27s-10.6-6-11.6-13C3.6 8.4 7.4 5 11.2 6c2.2.6 3.6 2.4 4.8 4 1.2-1.6 2.6-3.4 4.8-4 3.8-1 7.6 2.4 6.8 8-1 7-11.6 13-11.6 13z" />
      <path className="qi-b-stroke" d="M16 22.6v-6.2c0-2.6 1.6-4.4 4.4-4.6.2 2.8-1.6 4.6-4.4 4.6" />
    </>
  ),
  arrow: (
    <>
      <circle className="qi-a" cx="16" cy="16" r="12" />
      <path className="qi-wide" d="M10 16h12M17 11l5 5-5 5" />
    </>
  ),
  play: (
    <>
      <rect className="qi-a" x="3.5" y="7" width="25" height="18" rx="5" />
      <rect x="3.5" y="7" width="25" height="18" rx="5" />
      <path className="qi-b-fill" d="M13.6 11.8v8.4l7-4.2z" />
    </>
  ),
  award: (
    <>
      <path className="qi-b-soft" d="M11 18.6 8.4 28.4l4.2-2 3.4 2.6 1.4-9.4M21 18.6l2.6 9.8-4.2-2-1.8 1.4" />
      <path d="M11 18.6 8.4 28.4l4.2-2 3.4 2.6M21 18.6l2.6 9.8-4.2-2-3.4 2.6" />
      <circle className="qi-a" cx="16" cy="12.4" r="8.6" />
      <circle cx="16" cy="12.4" r="8.6" />
      <circle className="qi-thin" cx="16" cy="12.4" r="5.4" />
      <path className="qi-b-fill" d="m16 8.6 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" />
    </>
  ),
};

export function QIcon({ name, size = 24, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      className={`qi ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {P[name] ?? P.leaf}
    </svg>
  );
}
