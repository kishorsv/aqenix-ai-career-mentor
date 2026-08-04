import { Link } from "@tanstack/react-router";
import { AqenixMark } from "./AqenixMark";

export function Logo({ to = "/", showTagline = false }: { to?: string; showTagline?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-3 group">
      <span className="relative grid size-9 place-items-center">
        <span className="absolute inset-0 rounded-full bg-brand blur-lg opacity-25 group-hover:opacity-50 transition" />
        <AqenixMark className="relative size-9" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-bold tracking-tight text-white">
          AQENIX <span className="text-brand">AI</span>
        </span>
        {showTagline && (
          <span className="text-mono text-[9px] uppercase tracking-[0.32em] text-slate-500 mt-1">
            Career Mentor
          </span>
        )}
      </span>
    </Link>
  );
}

