"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { HackathonNav } from "@/components/HackathonNav";
import { JudgingCriteria } from "@/components/judging/JudgingCriteria";
import { MAX_CORE_TOTAL } from "@/lib/judging";
import { useEventPhase } from "@/lib/useEventPhase";
import { formatUkDayTime } from "@/lib/ukTime";
import { cn } from "@/lib/utils";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen grow flex-col bg-linear-to-br from-purple-900 via-blue-900 to-indigo-900">
      <HackathonNav title="⚖️ JUDGING ⚖️" />
      <div className="mx-auto w-full max-w-4xl space-y-6 p-3 sm:p-6">
        {children}
      </div>
    </main>
  );
}

export default function JudgingPage() {
  const sheet = useQuery(api.judging.myScoresheet);
  const viewer = useQuery(api.users.viewer);
  const times = useQuery(api.eventClock.getEventTimes);
  const phase = useEventPhase(times);

  if (sheet === undefined || !times || !phase) {
    return (
      <Shell>
        <p className="text-xl text-yellow-400" role="status">
          Loading...
        </p>
      </Shell>
    );
  }

  if (sheet === null) {
    return (
      <Shell>
        <div className="rounded-xl border border-cyan-400/20 bg-black/40 p-8 text-center text-cyan-200">
          This page is for judges. Ask an organiser if you should be on the
          panel.
        </div>
      </Shell>
    );
  }

  const scoreable = sheet.filter((row) => !row.isMine);
  const scored = scoreable.filter((row) => row.final !== null).length;
  const firstUnscored = scoreable.find((row) => row.final === null);

  return (
    <Shell>
      <header className="space-y-2">
        <h1 className="font-mono text-2xl font-bold text-yellow-400 sm:text-3xl">
          ⚖️ Judging
        </h1>
        <p className="inline-block rounded-full bg-purple-500/30 px-3 py-1 text-sm text-purple-100">
          {viewer?.isTechnicalJudge
            ? "🛠 You're a technical judge: score the criteria and fill in the Technical Check."
            : "You're a non-technical judge: score the criteria, and the market check if you have a view."}
        </p>
        <p className="text-cyan-100">
          {phase === "voting"
            ? `Judging is open until ${formatUkDayTime(times.votingClosesAt)}.`
            : phase === "closed"
              ? "Judging has closed. Thank you!"
              : `Judging opens ${formatUkDayTime(times.submissionsCloseAt)}, when submissions close.`}{" "}
          Go project by project: read the write-up, watch the demo and check the
          repo, then fill in the scorecard beside it and press Save &amp; next.
          Your scores are private to you and the organisers.
        </p>
        {phase === "voting" && firstUnscored && (
          <Link
            href={`/hackathon/submissions/${firstUnscored.submissionId}`}
            className="inline-block rounded-lg bg-green-500 px-5 py-2.5 font-bold text-white hover:bg-green-600 focus-visible:outline-2 focus-visible:outline-yellow-400"
          >
            {scored === 0 ? "Start judging →" : "Continue judging →"}
          </Link>
        )}
        {phase === "voting" && !firstUnscored && scoreable.length > 0 && (
          <p className="font-semibold text-green-300">
            ✓ You&apos;ve scored every project. You can still change your scores
            until judging closes.
          </p>
        )}
      </header>

      <details className="space-y-3 rounded-xl border border-cyan-400/20 bg-black/40 p-4 sm:p-6">
        <summary className="cursor-pointer text-lg font-bold text-yellow-300">
          How scoring works
        </summary>
        <div className="mt-3 space-y-3">
          <JudgingCriteria />
          <p className="text-sm text-gray-200">
            Only the three criteria are required. Use the market and technical
            checks where you have a view: the technical check is for technical
            judges. You can also use the normal 5-4-3-2-1 ballot on the Vote
            page, like everyone else.
          </p>
        </div>
      </details>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-yellow-300">Projects</h2>
          <p className="font-mono text-cyan-200" role="status">
            {scored} of {scoreable.length} scored
          </p>
        </div>
        {sheet.length === 0 ? (
          <div className="rounded-xl border border-cyan-400/20 bg-black/40 p-8 text-center text-cyan-200">
            No submissions yet.
          </div>
        ) : (
          <ul className="space-y-2">
            {sheet.map((row) => (
              <li key={row.submissionId}>
                <Link
                  href={`/hackathon/submissions/${row.submissionId}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-cyan-400/20 bg-black/40 p-4 hover:border-yellow-400/60 focus-visible:outline-2 focus-visible:outline-yellow-400"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-yellow-300">
                      {row.title}
                    </p>
                    <p className="truncate text-sm text-gray-400">
                      {row.teamName} · {row.tagline}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 font-mono text-sm",
                      row.isMine
                        ? "bg-gray-700 text-gray-300"
                        : row.final !== null
                          ? "bg-green-500/20 text-green-300"
                          : "bg-yellow-400/20 text-yellow-300",
                    )}
                  >
                    {row.isMine
                      ? "Your team"
                      : row.final !== null
                        ? `✓ ${row.final}/${MAX_CORE_TOTAL}${row.deduction ? ` (−${row.deduction})` : ""}`
                        : "To score"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Shell>
  );
}
