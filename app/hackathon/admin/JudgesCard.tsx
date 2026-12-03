"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/errorMessage";

export function JudgesCard() {
  const candidates = useQuery(api.judging.listCandidates);
  const setJudge = useMutation(api.judging.setJudge);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<Id<"users"> | null>(null);

  const toggle = async (userId: Id<"users">, isJudge: boolean) => {
    setBusyId(userId);
    try {
      await setJudge({ userId, isJudge });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update judges"));
    } finally {
      setBusyId(null);
    }
  };

  const judges = candidates?.filter((c) => c.isJudge) ?? [];
  const term = search.trim().toLowerCase();
  const matches = term
    ? (candidates ?? []).filter((c) =>
        c.displayName.toLowerCase().includes(term),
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
          They must sign in once before they show up here.
        </p>
        {candidates === undefined ? (
          <p className="text-sm text-gray-400" role="status">
            Loading…
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {judges.length === 0 && (
                <span className="text-sm text-gray-400">No judges yet.</span>
              )}
              {judges.map((judge) => (
                <span
                  key={judge.userId}
                  className="inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-sm text-white"
                >
                  {judge.displayName}
                  <button
                    type="button"
                    aria-label={`Remove ${judge.displayName} as a judge`}
                    disabled={busyId === judge.userId}
                    onClick={() => toggle(judge.userId, false)}
                    className="text-gray-300 hover:text-red-300"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <Input
              placeholder="Search people by display name to add a judge"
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
                    className="flex items-center justify-between gap-3 rounded bg-black/20 px-3 py-2 text-sm"
                  >
                    <span className="text-white">
                      {person.displayName}
                      <span className="ml-2 text-gray-400">
                        {person.teamName ? `· ${person.teamName}` : "· no team"}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={busyId === person.userId}
                      onClick={() => toggle(person.userId, !person.isJudge)}
                      className={
                        person.isJudge
                          ? "rounded border border-red-400/50 px-2 py-1 text-red-300 hover:bg-red-500/20"
                          : "rounded border border-green-400/50 px-2 py-1 text-green-300 hover:bg-green-500/20"
                      }
                    >
                      {person.isJudge ? "Remove judge" : "Make judge"}
                    </button>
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
