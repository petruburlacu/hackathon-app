"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { HackathonNav } from "@/components/HackathonNav";
import {
  CORE_CRITERIA,
  MARKET_NOTES,
  MAX_CORE_TOTAL,
  TECHNICAL_CRITERION,
} from "@/lib/judging";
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
  const scored = scoreable.filter((row) => row.total !== null).length;

  return (
    <Shell>
      <header className="space-y-2">
        <h1 className="font-mono text-2xl font-bold text-yellow-400 sm:text-3xl">
          ⚖️ Judging
        </h1>
        <p className="text-cyan-100">
          {phase === "voting"
            ? `Judging is open until ${formatUkDayTime(times.votingClosesAt)}.`
            : phase === "closed"
              ? "Judging has closed. Thank you!"
              : `Judging opens ${formatUkDayTime(times.submissionsCloseAt)}, when submissions close.`}{" "}
          Open each project, read the write-up, watch the demo and check the
          repo, then fill in the scorecard at the bottom of the page. Your
          scores are private to you and the organisers.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-cyan-400/20 bg-black/40 p-4 sm:p-6">
        <h2 className="text-lg font-bold text-yellow-300">How scoring works</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-200">
          {CORE_CRITERIA.map((criterion) => (
            <li key={criterion.key}>
              <span className="font-semibold text-yellow-200">
                {criterion.label} (1–5):
              </span>{" "}
              {criterion.question}
            </li>
          ))}
          <li>
            Score out of {MAX_CORE_TOTAL}: the three scores added up, each worth
            a third.
          </li>
          <li>
            <span className="font-semibold text-yellow-200">
              {TECHNICAL_CRITERION.label}:
            </span>{" "}
            only if you&apos;re comfortable reviewing code. Kept separate from
            the score out of {MAX_CORE_TOTAL}.
          </li>
          <li>
            <span className="font-semibold text-yellow-200">
              Competitor / market check:
            </span>{" "}
            optional notes on{" "}
            {MARKET_NOTES.map((note) => note.label).join(", ")}. Not scored, but
            used for tie-breakers and choosing PoCs.
          </li>
          <li>
            The judges&apos; scores decide the Judges&apos; Choice award. You
            can also use the normal 5-4-3-2-1 points ballot on the Vote page,
            like everyone else.
          </li>
        </ul>
      </section>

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
                        : row.total !== null
                          ? "bg-green-500/20 text-green-300"
                          : "bg-yellow-400/20 text-yellow-300",
                    )}
                  >
                    {row.isMine
                      ? "Your team"
                      : row.total !== null
                        ? `✓ ${row.total}/${MAX_CORE_TOTAL}${row.technical !== null ? ` · tech ${row.technical}` : ""}`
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
