import React from "react";
import Link from "next/link";
import { NordicSwanLogo } from "./NordicSwanLogo";

interface TopBarProps {
  subtitle?: string;
  maxWidthClass?: string;
  actions?: React.ReactNode;
}

export function TopBar({
  subtitle = "Nordic Youth Council · Working Groups",
  maxWidthClass = "max-w-4xl",
  actions,
}: TopBarProps) {
  return (
    <header className="bg-white border-t-[3px] border-t-[#006eb6] border-b border-b-[#dce4ec] sticky top-0 z-30">
      <div
        className={`${maxWidthClass} mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4`}
      >
        <Link
          href="/"
          className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006eb6] rounded-md pr-1"
        >
          <NordicSwanLogo className="w-9 h-9 text-[#006eb6] shrink-0 transition-transform duration-200 group-hover:scale-[1.03]" />
          <div className="leading-tight">
            <span className="font-display font-bold text-[#1a222c] text-[15px] sm:text-base tracking-tight block">
              UNR Yearly Session
            </span>
            <span className="text-xs text-[#596573] block">{subtitle}</span>
          </div>
        </Link>

        {actions && <div className="flex items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  );
}
