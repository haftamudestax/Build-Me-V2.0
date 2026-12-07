import { Link } from "react-router-dom";

import { BrandLogo, HexBadge } from "@build-me/ui/navbar";

function HdyMarkContent() {
  return (
    <>
      <rect x="18" y="23" width="7" height="22" fill="var(--color-white)" />
      <rect x="33" y="23" width="7" height="22" fill="var(--color-white)" />
      <rect x="18" y="31" width="22" height="6" fill="var(--color-white)" />
      <path
        d="M31 22L24 35H28L25 48L36 32H31L31 22Z"
        fill="var(--color-black)"
      />
    </>
  );
}

function HdyMarkDecorations() {
  return (
    <>
      <path
        d="M27 14L24 17L27 20"
        stroke="var(--color-white)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M31 14L34 17L31 20"
        stroke="var(--color-white)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

export function DashboardLogo() {
  return (
    <BrandLogo
      className="flex items-center gap-2 rounded-md px-1 py-1 transition-colors duration-200 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
      as={Link}
      href="/dashboard"
      ariaLabel="Dashboard home"
      mark={
        <HexBadge
          size={46}
          outerColor="#D99B16"
          midColor="#F7B733"
          innerColor="#D99B16"
          decorations={<HdyMarkDecorations />}
        >
          <HdyMarkContent />
        </HexBadge>
      }
      wordmark={
        <span className="text-base font-semibold tracking-tight text-black sm:text-lg">
          Haftamu Desta
        </span>
      }
    />
  );
}
