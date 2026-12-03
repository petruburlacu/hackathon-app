"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/errorMessage";
import { cn } from "@/lib/utils";

const ADD_BUTTON =
  "rounded border px-2 py-1 text-xs disabled:opacity-50 border-green-400/50 text-green-300 hover:bg-green-500/20";

export function JudgesCard() {
  const candidates = useQuery(api.judging.listCandidates);
  const setJudge = useMutation(api.judging.setJudge);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<Id<"users"> | null>(null);

  const update = async (
    userId: Id<"users">,
    isJudge: boolean,
    technical?: boolean,
  ) => {
    setBusyId(userId);
    try {
      await setJudge({ userId, isJudge, technical });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update judges"));
    } finally {
      setBusyId(null);
    }
  };

  const judges = candidates?.filter((c) => c.isJudge) ?? [];
  const technicalCount = judges.filter((j) => j.technical).length;
  const term = search.trim().toLowerCase();
  const matches = term
    ? (candidates ?? []).filter(
        (c) =>
          c.displayName.toLowerCase().includes(term) ||
          (c.companyEmail ?? "").toLowerCase().includes(term),
      )
    : [];

  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardHeader>
        <CardTitle className="text-yellow-400 font-mono">⚖️ Judges</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-gray-500">
          Judges get a Judging page and a private scorecard on every submission.
          Technical judges also get the Technical Check. People must sign in
          once before they show up here. Click a judge&apos;s badge to switch
          between technical and non-technical.
        </p>
        {candidates === undefined ? (
          <p className="text-sm text-gray-400" role="status">
            Loading…
          </p>
        ) : (
          <>
            <p className="text-sm text-cyan-200">
              {judges.length} judges · {technicalCount} technical ·{" "}
              {judges.length - technicalCount} non-technical
            </p>
            <div className="flex flex-wrap gap-2">
              {judges.length === 0 && (
                <span className="text-sm text-gray-400">No judges yet.</span>
              )}
              {judges.map((judge) => (
                <span
                  key={judge.userId}
                  className="inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/20 py-1 pl-3 pr-2 text-sm text-white"
                >
                  {judge.displayName}
                  <button
                    type="button"
                    disabled={busyId === judge.userId}
                    onClick={() => update(judge.userId, true, !judge.technical)}
                    aria-label={`${judge.displayName} is a ${judge.technical ? "technical" : "non-technical"} judge. Switch to ${judge.technical ? "non-technical" : "technical"}`}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs",
                      judge.technical
                        ? "bg-cyan-400 text-black hover:bg-cyan-300"
                        : "bg-gray-600 text-gray-100 hover:bg-gray-500",
                    )}
                  >
                    {judge.technical ? "🛠 Technical" : "Non-technical"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${judge.displayName} as a judge`}
                    disabled={busyId === judge.userId}
                    onClick={() => update(judge.userId, false)}
                    className="text-gray-300 hover:text-red-300"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <Input
              placeholder="Search people by name or email to add a judge"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-black/20 border-cyan-400/30 text-white"
            />
            {term && (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {matches.length === 0 && (
                  <li className="text-sm text-gray-400">
                    Nobody matches “{search}”.
                  </li>
                )}
                {matches.map((person) => (
                  <li
                    key={person.userId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded bg-black/20 px-3 py-2 text-sm"
                  >
                    <span className="text-white">
                      {person.displayName}
                      <span className="ml-2 text-gray-400">
                        {person.teamName ? `· ${person.teamName}` : "· no team"}
                        {person.companyEmail && ` · ${person.companyEmail}`}
                      </span>
                    </span>
                    {person.isJudge ? (
                      <span className="text-xs text-purple-200">
                        Judge (
                        {person.technical ? "technical" : "non-technical"})
                      </span>
                    ) : (
                      <span className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === person.userId}
                          onClick={() => update(person.userId, true, false)}
                          className={ADD_BUTTON}
                        >
                          Make judge
                        </button>
                        <button
                          type="button"
                          disabled={busyId === person.userId}
                          onClick={() => update(person.userId, true, true)}
                          className={ADD_BUTTON}
                        >
                          Make technical judge
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
