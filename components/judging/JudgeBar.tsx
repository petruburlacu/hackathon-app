"use client";

import Link from "next/link";
import type { JudgeNav } from "@/lib/judging";

const linkClass =
  "rounded-md border border-purple-300/40 px-3 py-1.5 text-sm text-purple-100 hover:border-yellow-400 hover:text-yellow-300";

function href(id: string) {
  return `/hackathon/submissions/${id}`;
}

export function JudgeBar({ nav }: { nav: JudgeNav }) {
  return (
    <nav
      aria-label="Judging progress"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-400/40 bg-purple-950/60 px-4 py-3"
    >
      <div className="text-sm text-purple-100">
        <Link
          href="/hackathon/judging"
          className="font-semibold text-yellow-300 hover:underline"
        >
          ⚖️ Judging
        </Link>
        <span className="ml-3 font-mono">
          {nav.position > 0
            ? `Project ${nav.position} of ${nav.count}`
            : "Your team's project"}{" "}
          · {nav.scored} scored
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href="#scorecard" className={`${linkClass} lg:hidden`}>
          Score this project ↓
        </a>
        {nav.prev && (
          <Link href={href(nav.prev)} className={linkClass}>
            ← Previous
          </Link>
        )}
        {nav.next && (
          <Link href={href(nav.next)} className={linkClass}>
            Next →
          </Link>
        )}
        {nav.nextUnscored && nav.nextUnscored !== nav.next && (
          <Link href={href(nav.nextUnscored)} className={linkClass}>
            Next to score ⇥
          </Link>
        )}
      </div>
    </nav>
  );
}
