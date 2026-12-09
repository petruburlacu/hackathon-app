"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { LeaderboardRow } from "@/convex/leaderboard";
import { PrizeIneligibleBadge } from "@/components/submission/PrizeIneligibleBadge";
import { Card, CardContent } from "@/components/ui/card";
import { useEventPhase } from "@/lib/useEventPhase";
import { formatUkDayTime } from "@/lib/ukTime";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 p-3 sm:p-4 lg:p-6">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">{children}</div>
    </div>
  );
}

function Notice({
  icon,
  title,
  subtitle,
}: {
  icon: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardContent className="p-12 text-center">
        <div className="text-6xl mb-4">{icon}</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-yellow-400 font-mono">
          {title}
        </h1>
        {subtitle && <p className="mt-3 text-cyan-200">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

function Thumbnail({ row }: { row: LeaderboardRow }) {
  if (row.coverUrl) {
    return (
      <Image
        src={row.coverUrl}
        alt=""
        width={64}
        height={64}
        className="h-12 w-12 sm:h-16 sm:w-16 shrink-0 rounded-lg object-cover border border-cyan-400/20"
      />
    );
  }
  return (
    <div
      aria-hidden
      className="h-12 w-12 sm:h-16 sm:w-16 shrink-0 rounded-lg bg-linear-to-br from-cyan-500/40 to-purple-600/40 border border-cyan-400/20 flex items-center justify-center text-xl sm:text-2xl font-bold text-white/80"
    >
      {row.title.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}

function BoardRow({
  row,
  topTotal,
  hasPrizeStandings,
}: {
  row: LeaderboardRow;
  topTotal: number;
  hasPrizeStandings: boolean;
}) {
  const width = topTotal > 0 ? (row.totalPoints / topTotal) * 100 : 0;
  // Everyone ties for 1st before the first vote; a row of gold medals reads as a result.
  const hasPoints = row.totalPoints > 0;
  // Only 1st place wins a prize; once anything is ineligible, the prize standings decide it.
  const isFirst = hasPrizeStandings
    ? row.prize?.rank === 1 && row.prize.points > 0
    : row.rank === 1 && hasPoints;
  const medalInRankColumn = isFirst && !hasPrizeStandings;
  return (
    <li>
      <Link
        href={`/hackathon/submissions/${row.submissionId}`}
        className="flex items-center gap-3 sm:gap-4 rounded-xl bg-black/30 border border-cyan-400/10 p-3 sm:p-4 transition-colors hover:border-yellow-400/40 hover:bg-black/40"
      >
        <div className="w-10 shrink-0 text-center">
          <span className="sr-only">
            {hasPoints ? `Rank ${row.rank}` : "No points yet"}
            {isFirst && ", 1st place"}
          </span>
          {medalInRankColumn ? (
            <span aria-hidden="true" className="text-3xl">
              🥇
            </span>
          ) : !hasPoints ? (
            <span
              aria-hidden="true"
              className="text-lg font-bold font-mono text-gray-500"
            >
              –
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="text-lg font-bold font-mono text-cyan-300"
            >
              #{row.rank}
            </span>
          )}
        </div>
        <div className={hasPrizeStandings ? "hidden sm:block" : undefined}>
          <Thumbnail row={row} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="min-w-0">
            <div className="truncate font-bold text-yellow-300">
              {row.title}
            </div>
            <div className="truncate text-sm text-gray-400">{row.teamName}</div>
            {(row.judgesChoice || row.prizeIneligible) && (
              <div className="mt-1 flex flex-wrap gap-1">
                {row.judgesChoice && (
                  <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-yellow-400/60 bg-yellow-400/15 px-2.5 py-0.5 text-xs font-semibold text-yellow-200 sm:rounded-full sm:whitespace-nowrap">
                    <span aria-hidden="true" className="text-base leading-none">
                      🏅
                    </span>
                    Judges&apos; Choice
                  </span>
                )}
                {row.prizeIneligible && <PrizeIneligibleBadge />}
              </div>
            )}
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-linear-to-r from-yellow-400 to-pink-500 transition-[width] duration-500"
              style={{ width: `${width}%` }}
            />
          </div>
        </div>
        <div
          className={`${hasPrizeStandings ? "w-14 sm:w-20" : "w-20"} shrink-0 text-right`}
        >
          <div className="text-xl sm:text-2xl font-bold font-mono text-white">
            {row.totalPoints}
          </div>
          <div className="text-xs text-gray-400">
            {row.voterCount} {row.voterCount === 1 ? "voter" : "voters"}
          </div>
        </div>
        {hasPrizeStandings && (
          <div className="w-16 sm:w-24 shrink-0 text-right">
            <div className="text-xl sm:text-2xl font-bold font-mono text-yellow-300">
              {isFirst && (
                <span aria-hidden="true" className="mr-1">
                  🥇
                </span>
              )}
              {row.prize?.points ?? "–"}
            </div>
            <div className="text-xs text-gray-400">
              {row.prize ? `prize #${row.prize.rank}` : "no prize"}
            </div>
          </div>
        )}
      </Link>
    </li>
  );
}

export function Leaderboard() {
  const times = useQuery(api.eventClock.getEventTimes);
  const board = useQuery(api.leaderboard.get);
  const phase = useEventPhase(times);

  if (!times || !board || !phase) {
    return (
      <Shell>
        <div className="text-center text-yellow-400 text-xl">Loading...</div>
      </Shell>
    );
  }

  if (phase === "before" || phase === "submissions") {
    return (
      <Shell>
        <Notice
          icon="🏆"
          title={`Voting opens ${formatUkDayTime(times.submissionsCloseAt)}`}
        />
      </Shell>
    );
  }

  const isFinal = phase === "closed";
  const topTotal = board.rows[0]?.totalPoints ?? 0;
  const prizeTie = board.rows.some(
    (row, i, rows) =>
      row.prize !== null &&
      rows.some((other, j) => j !== i && other.prize?.rank === row.prize!.rank),
  );

  return (
    <Shell>
      <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-yellow-400 font-mono">
              {isFinal ? "Final results" : "Live points"}
            </h1>
            {isFinal ? (
              <span className="text-sm text-gray-400">
                Voting closed {formatUkDayTime(times.votingClosesAt)}
              </span>
            ) : (
              <span className="flex items-center gap-2 text-sm text-green-300">
                <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                Live · voting closes {formatUkDayTime(times.votingClosesAt)}
              </span>
            )}
          </div>
          {board.hasPrizeStandings && (
            <p className="text-sm text-gray-400">
              Some projects are not prize-eligible. Votes are the points as
              cast. Prize is the same ballots recounted without those projects:
              each choice moves up one place for every ineligible choice ranked
              above it. 🥇 marks 1st place.
              {prizeTie && " Tied projects share a prize rank."}
            </p>
          )}
          {board.rows.length === 0 ? (
            <p className="py-8 text-center text-cyan-200">
              No submissions yet.
            </p>
          ) : (
            <ol className="space-y-2 sm:space-y-3">
              {board.rows.map((row) => (
                <BoardRow
                  key={row.submissionId}
                  row={row}
                  topTotal={topTotal}
                  hasPrizeStandings={board.hasPrizeStandings}
                />
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </Shell>
  );
}
