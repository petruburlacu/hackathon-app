"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { ballotSlots } from "@/lib/ballot";
import type { Phase } from "@/lib/eventPhase";
import {
  nextMilestone,
  pointsLeft,
  timeLeft,
  turnoutCheer,
  turnoutPercent,
} from "@/lib/pulse";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-xl border border-cyan-400/20 bg-black/40 p-4 backdrop-blur-xs sm:p-5";

function Countdown({ until, label }: { until: number; label: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = timeLeft(until, now);
  const parts: [number, string][] = [
    [left.days, "days"],
    [left.hours, "hrs"],
    [left.minutes, "min"],
    [left.seconds, "sec"],
  ];
  return (
    <div className={cn(CARD, "text-center")}>
      <p className="text-sm uppercase tracking-widest text-pink-300">
        ⏳ {label}
      </p>
      <div
        className="mt-2 flex justify-center gap-2 sm:gap-4"
        role="timer"
        aria-live="off"
      >
        {parts.map(([value, label]) => (
          <div
            key={label}
            className="min-w-16 rounded-lg bg-black/40 px-3 py-2"
          >
            <div className="font-mono text-3xl font-bold text-yellow-300 tabular-nums sm:text-4xl">
              {String(value).padStart(2, "0")}
            </div>
            <div className="text-xs text-cyan-200">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MyBallot() {
  const ballot = useQuery(api.voting.myBallot);
  if (!ballot) return null;
  const slots = ballotSlots(ballot);
  const left = pointsLeft(ballot.map((entry) => entry.points));
  return (
    <div className={CARD}>
      <p className="font-semibold text-yellow-300">🗳️ Your ballot</p>
      <div className="mt-3 flex gap-2">
        {slots.map(({ points, holder }) => (
          <span
            key={points}
            title={holder ? `Given to ${holder.title}` : "Still to give"}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-lg border font-mono text-lg font-bold",
              holder
                ? "border-yellow-300 bg-yellow-400 text-black"
                : "border-dashed border-cyan-400/40 text-cyan-300",
            )}
          >
            {points}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-cyan-100">
        {left === 0
          ? "Ballot complete! 🎉 You can still move points around until voting closes."
          : `You have ${left} of 15 points left to give.`}
      </p>
      <Link
        href="/hackathon/submissions"
        className="mt-3 inline-block rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-black hover:bg-yellow-300"
      >
        {left === 15 ? "Find your favourites →" : "Back to the projects →"}
      </Link>
    </div>
  );
}

function Turnout({ voters, people }: { voters: number; people: number }) {
  const percent = turnoutPercent(voters, people);
  const goal = nextMilestone(percent);
  return (
    <div className={CARD}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-yellow-300">📣 Turnout</p>
        <p className="font-mono text-cyan-200">
          {voters} of {people} people
        </p>
      </div>
      <div
        className="relative mt-3 h-4 overflow-hidden rounded-full bg-black/50"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Share of people who have voted"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-pink-500 via-yellow-400 to-green-400 transition-all"
          style={{ width: `${percent}%` }}
        />
        {goal !== null && (
          <div
            className="absolute top-0 h-full w-0.5 bg-white/70"
            style={{ left: `${goal}%` }}
            aria-hidden
          />
        )}
      </div>
      <p className="mt-2 text-sm text-cyan-100">
        <span className="font-mono font-bold text-white">{percent}%</span> ·{" "}
        {turnoutCheer(percent)}
        {goal !== null && goal < 100 && ` Next stop: ${goal}%.`}
      </p>
    </div>
  );
}

function Stat({
  emoji,
  value,
  label,
}: {
  emoji: string;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-cyan-400/20 bg-black/40 p-4 text-center transition-transform hover:-translate-y-0.5 hover:border-yellow-400/50">
      <div className="text-2xl" aria-hidden>
        {emoji}
      </div>
      <div className="font-mono text-3xl font-bold text-cyan-300">{value}</div>
      <div className="text-xs text-gray-300">{label}</div>
    </div>
  );
}

function FeelingLucky() {
  const router = useRouter();
  const cards = useQuery(api.gallery.listSubmissions);
  const others = (cards ?? []).filter((card) => !card.isMine);
  if (others.length === 0) return null;
  const go = () => {
    const pick = others[Math.floor(Math.random() * others.length)];
    router.push(`/hackathon/submissions/${pick._id}`);
  };
  return (
    <div
      className={cn(CARD, "flex flex-wrap items-center justify-between gap-3")}
    >
      <div>
        <p className="font-semibold text-yellow-300">🎲 Feeling lucky?</p>
        <p className="text-sm text-cyan-100">
          Not sure where to start? Jump into a random project.
        </p>
      </div>
      <button
        type="button"
        onClick={go}
        className="rounded-lg border border-pink-400/60 bg-pink-500/20 px-4 py-2 font-bold text-pink-100 hover:bg-pink-500/40"
      >
        Surprise me
      </button>
    </div>
  );
}

function Progress({
  title,
  done,
  total,
  unit,
}: {
  title: string;
  done: number;
  total: number;
  unit: string;
}) {
  const percent = turnoutPercent(done, total);
  return (
    <div className={CARD}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-yellow-300">{title}</p>
        <p className="font-mono text-cyan-200">
          {done} of {total} {unit}
        </p>
      </div>
      <div
        className="mt-3 h-4 overflow-hidden rounded-full bg-black/50"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={title}
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-cyan-400 via-purple-400 to-pink-400 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function RoleMix({ devs, nonDevs }: { devs: number; nonDevs: number }) {
  const total = devs + nonDevs;
  if (total === 0) return null;
  const devShare = Math.round((devs / total) * 100);
  return (
    <div className={CARD}>
      <p className="font-semibold text-yellow-300">🤝 Who&apos;s building</p>
      <div className="mt-3 flex h-4 overflow-hidden rounded-full" aria-hidden>
        <div className="bg-blue-500" style={{ width: `${devShare}%` }} />
        <div className="bg-pink-500" style={{ width: `${100 - devShare}%` }} />
      </div>
      <p className="mt-2 text-sm text-cyan-100">
        💻 {devs} developers · 🎨 {nonDevs} non-developers. Every role counts!
      </p>
    </div>
  );
}

export function NumbersGrid({
  pulse,
}: {
  pulse: NonNullable<FunctionReturnType<typeof api.dashboard.pulse>>;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Stat emoji="🙋" value={pulse.people} label="people signed up" />
      <Stat emoji="🧑‍💻" value={pulse.builders} label="people building" />
      <Stat emoji="👥" value={pulse.teams} label="teams" />
      <Stat emoji="🚀" value={pulse.submissions} label="projects submitted" />
      <Stat emoji="💡" value={pulse.ideas} label="ideas pitched" />
      {pulse.voters > 0 ? (
        <Stat emoji="🎯" value={pulse.pointsGiven} label="points handed out" />
      ) : (
        <Stat emoji="👍" value={pulse.ideaUpvotes} label="idea upvotes" />
      )}
    </div>
  );
}

export function VotingPulse({
  phase,
  submissionsCloseAt,
  votingClosesAt,
}: {
  phase: Phase;
  submissionsCloseAt: number;
  votingClosesAt: number;
}) {
  const pulse = useQuery(api.dashboard.pulse);
  if (!pulse) return null;
  const voting = phase === "voting";
  const building = phase === "submissions";

  return (
    <section aria-label="Hackathon in numbers" className="space-y-4">
      {building && (
        <Countdown until={submissionsCloseAt} label="Submissions close in" />
      )}
      {voting && <Countdown until={votingClosesAt} label="Voting closes in" />}
      <div className="grid gap-4 md:grid-cols-2">
        {voting && <MyBallot />}
        {(voting || phase === "closed") && (
          <Turnout voters={pulse.voters} people={pulse.people} />
        )}
        {building && (
          <Progress
            title="📝 Write-ups in"
            done={pulse.teamsSubmitted}
            total={pulse.teams}
            unit="teams"
          />
        )}
        {building && <RoleMix devs={pulse.devs} nonDevs={pulse.nonDevs} />}
      </div>
      <div>
        <h2 className="mb-3 text-center font-mono text-xl font-bold text-yellow-400 sm:text-2xl">
          📊 Hackathon in numbers
        </h2>
        <NumbersGrid pulse={pulse} />
        {pulse.topIdea && (
          <p className="mt-3 text-center text-sm text-cyan-100">
            💡 Most-loved idea:{" "}
            <span className="font-semibold text-yellow-300">
              {pulse.topIdea.title}
            </span>{" "}
            ({pulse.topIdea.votes} upvotes)
          </p>
        )}
      </div>
      {voting && <FeelingLucky />}
    </section>
  );
}
