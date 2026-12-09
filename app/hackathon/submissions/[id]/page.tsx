"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import type { JSONContent } from "@tiptap/react";
import { api } from "@/convex/_generated/api";
import { HackathonNav } from "@/components/HackathonNav";
import { PrizeIneligibleBadge } from "@/components/submission/PrizeIneligibleBadge";
import { SubmissionReader } from "@/components/submission/SubmissionReader";
import { BallotBar } from "@/components/voting/BallotBar";
import { Cover } from "@/components/voting/Cover";
import { CoverViewer } from "@/components/voting/CoverViewer";
import { PointButtons } from "@/components/voting/PointButtons";
import { JudgeScorecard } from "@/components/judging/JudgeScorecard";
import { JudgeBar } from "@/components/judging/JudgeBar";
import { judgeNav } from "@/lib/judging";
import { useEventPhase } from "@/lib/useEventPhase";

function BackLink() {
  return (
    <Link
      href="/hackathon/submissions"
      className="inline-block text-sm text-cyan-300 hover:text-yellow-300"
    >
      ← All submissions
    </Link>
  );
}

export default function SubmissionReadPage() {
  const { id } = useParams<{ id: string }>();
  const submission = useQuery(api.gallery.getSubmissionPage, { id });
  const times = useQuery(api.eventClock.getEventTimes);
  const phase = useEventPhase(times);
  const voting = phase === "voting";
  const viewer = useQuery(api.users.viewer);
  const judging = voting && viewer?.isJudge === true;
  const sheet = useQuery(api.judging.myScoresheet, judging ? {} : "skip");
  const nav = judging && sheet ? judgeNav(sheet, id) : null;

  return (
    <main className="flex min-h-screen grow flex-col bg-linear-to-br from-purple-900 via-blue-900 to-indigo-900">
      <HackathonNav title="🗳️ SUBMISSIONS 🗳️" />
      {voting && <BallotBar />}
      {submission === undefined || !phase ? (
        <div className="flex flex-1 items-center justify-center text-xl text-yellow-400">
          Loading...
        </div>
      ) : submission === null ? (
        <div className="mx-auto mt-12 max-w-md space-y-4 rounded-xl border border-cyan-400/20 bg-black/40 p-8 text-center">
          <h1 className="text-2xl font-bold text-yellow-400">
            Submission not found
          </h1>
          <p className="text-gray-300">
            It may have been removed, or the link is wrong.
          </p>
          <BackLink />
        </div>
      ) : judging ? (
        <div className="mx-auto w-full max-w-7xl p-3 sm:p-6">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:items-start lg:gap-6">
            <article className="min-w-0 space-y-5">
              {nav && <JudgeBar nav={nav} />}
              <BackLink />
              <div className="overflow-hidden rounded-xl border border-cyan-400/20">
                {submission.coverUrl ? (
                  <CoverViewer
                    url={submission.coverUrl}
                    title={submission.title}
                  />
                ) : (
                  <Cover
                    url={null}
                    title={submission.title}
                    sizes="(min-width: 768px) 768px, 100vw"
                  />
                )}
              </div>
              <header className="space-y-1">
                <h1 className="text-2xl font-bold text-yellow-400 sm:text-3xl">
                  {submission.title}
                </h1>
                <p className="text-sm text-gray-400">
                  {submission.teamName}
                  {submission.isMine && " · your team"}
                </p>
                {submission.prizeIneligible && (
                  <PrizeIneligibleBadge focusable />
                )}
                <p className="pt-1 text-lg text-gray-100">
                  {submission.tagline}
                </p>
              </header>
              {submission.idea && (
                <details className="rounded-xl border border-cyan-400/20 bg-black/30 p-4 text-sm">
                  <summary className="cursor-pointer text-cyan-200">
                    Based on the idea:{" "}
                    <span className="font-semibold text-yellow-300">
                      {submission.idea.title}
                    </span>
                  </summary>
                  <p className="mt-2 whitespace-pre-wrap text-gray-300">
                    {submission.idea.description}
                  </p>
                </details>
              )}
              <div className="rounded-xl border border-cyan-400/20 bg-black/40 p-4 sm:p-6">
                {submission.content ? (
                  <SubmissionReader
                    content={submission.content as JSONContent}
                  />
                ) : (
                  <p className="text-gray-400">This write-up is empty.</p>
                )}
              </div>
              {voting && (
                <section
                  aria-label="Your public ballot"
                  className="rounded-xl border border-yellow-400/30 bg-black/40 p-4"
                >
                  <p className="mb-2 text-sm font-semibold text-yellow-300">
                    🗳️ Your public ballot for 1st place. This is separate from
                    your judge scorecard.
                  </p>
                  <PointButtons
                    submissionId={submission._id}
                    isMine={submission.isMine}
                  />
                </section>
              )}
            </article>
            {/* Pinned beside the write-up on wide screens so judges can score while they read. */}
            <aside
              id="scorecard"
              className="mt-5 scroll-mt-36 lg:sticky lg:top-[9.5rem] lg:mt-0 lg:max-h-[calc(100vh-10.5rem)] lg:overflow-y-auto"
            >
              <JudgeScorecard
                submissionId={submission._id}
                isMine={submission.isMine}
                nextId={nav?.nextUnscored ?? null}
                technical={viewer?.isTechnicalJudge === true}
              />
            </aside>
          </div>
        </div>
      ) : (
        <article className="mx-auto w-full max-w-3xl space-y-5 p-3 sm:p-6">
          <BackLink />
          <div className="overflow-hidden rounded-xl border border-cyan-400/20">
            {submission.coverUrl ? (
              <CoverViewer url={submission.coverUrl} title={submission.title} />
            ) : (
              <Cover
                url={null}
                title={submission.title}
                sizes="(min-width: 768px) 768px, 100vw"
              />
            )}
          </div>
          <header className="space-y-1">
            <h1 className="text-2xl font-bold text-yellow-400 sm:text-3xl">
              {submission.title}
            </h1>
            <p className="text-sm text-gray-400">
              {submission.teamName}
              {submission.isMine && " · your team"}
            </p>
            {submission.prizeIneligible && <PrizeIneligibleBadge focusable />}
            <p className="pt-1 text-lg text-gray-100">{submission.tagline}</p>
          </header>
          {voting && (
            <section
              aria-label="Your points for this project"
              className="rounded-xl border border-yellow-400/30 bg-black/40 p-4"
            >
              <PointButtons
                submissionId={submission._id}
                isMine={submission.isMine}
              />
            </section>
          )}
          {submission.idea && (
            <details className="rounded-xl border border-cyan-400/20 bg-black/30 p-4 text-sm">
              <summary className="cursor-pointer text-cyan-200">
                Based on the idea:{" "}
                <span className="font-semibold text-yellow-300">
                  {submission.idea.title}
                </span>
              </summary>
              <p className="mt-2 whitespace-pre-wrap text-gray-300">
                {submission.idea.description}
              </p>
            </details>
          )}
          <div className="rounded-xl border border-cyan-400/20 bg-black/40 p-4 sm:p-6">
            {submission.content ? (
              <SubmissionReader content={submission.content as JSONContent} />
            ) : (
              <p className="text-gray-400">This write-up is empty.</p>
            )}
          </div>
        </article>
      )}
    </main>
  );
}
