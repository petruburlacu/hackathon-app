"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PrizeIneligibleBadge } from "@/components/submission/PrizeIneligibleBadge";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errorMessage";

type Pending =
  | {
      kind: "eligibility";
      submissionId: Id<"submissions">;
      title: string;
      eligible: boolean;
    }
  | { kind: "reveal"; revealed: boolean };

export function PrizeEligibilityCard() {
  const submissions = useQuery(api.submissions.listForEligibility);
  const board = useQuery(api.leaderboard.get);
  const setPrizeEligible = useMutation(api.submissions.setPrizeEligible);
  const setRevealed = useMutation(api.leaderboard.setJudgesChoiceRevealed);
  const [pending, setPending] = useState<Pending | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const preview = board?.judgesChoicePreview ?? null;

  const handleConfirm = async () => {
    if (!pending) return;
    setIsSaving(true);
    try {
      if (pending.kind === "eligibility") {
        await setPrizeEligible({
          submissionId: pending.submissionId,
          eligible: pending.eligible,
        });
        toast.success(
          pending.eligible
            ? `${pending.title} is prize-eligible again`
            : `${pending.title} marked not prize-eligible`,
        );
      } else {
        await setRevealed({ revealed: pending.revealed });
        toast.success(
          pending.revealed
            ? "Judges' Choice is now shown on the leaderboard"
            : "Judges' Choice is hidden again",
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardHeader>
        <CardTitle className="text-yellow-400 font-mono">🏆 Prizes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-yellow-300">
            Judges&apos; Choice
          </h3>
          {preview === null ? (
            <p className="text-sm text-gray-400" role="status">
              Loading…
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-200">
                {preview.winner === null
                  ? "No prize-eligible project has judges' scores yet."
                  : "tiedAtTop" in preview.winner
                    ? "Tied at the top of the judges' scores: no badge is shown until organisers settle it."
                    : `Winner: ${preview.winner.title}.`}{" "}
                <span className="text-gray-400">
                  {preview.revealed
                    ? "Shown on the leaderboard."
                    : "Not revealed yet."}
                </span>
              </p>
              <Button
                size="sm"
                disabled={isSaving}
                onClick={() =>
                  setPending({ kind: "reveal", revealed: !preview.revealed })
                }
                className="bg-yellow-400 text-black hover:bg-yellow-300"
              >
                {preview.revealed ? "Hide" : "Reveal"}
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-yellow-300">
            Prize eligibility
          </h3>
          <p className="text-xs text-gray-500">
            Mark a project not prize-eligible only after speaking to the team.
            Its votes stay on the leaderboard; prize standings and Judges&apos;
            Choice skip it.
          </p>
          {submissions === undefined ? (
            <p className="text-sm text-gray-400" role="status">
              Loading…
            </p>
          ) : (
            <ul className="space-y-2">
              {submissions.map((submission) => (
                <li
                  key={submission.submissionId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-black/30 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-yellow-300">
                      {submission.title}
                    </div>
                    <div className="text-xs text-gray-400">
                      {submission.teamName}
                    </div>
                    {submission.prizeIneligible && (
                      <PrizeIneligibleBadge className="mt-1" />
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isSaving}
                    onClick={() =>
                      setPending({
                        kind: "eligibility",
                        submissionId: submission.submissionId,
                        title: submission.title,
                        eligible: submission.prizeIneligible,
                      })
                    }
                    className="border-cyan-400/30 bg-black/20 text-cyan-200"
                  >
                    {submission.prizeIneligible
                      ? "Make eligible"
                      : "Mark not eligible"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardContent>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={
          pending?.kind === "reveal"
            ? pending.revealed
              ? "Reveal Judges' Choice?"
              : "Hide Judges' Choice?"
            : pending?.eligible
              ? "Make prize-eligible?"
              : "Mark not prize-eligible?"
        }
        confirmLabel="Confirm"
        onConfirm={handleConfirm}
      >
        {pending?.kind === "reveal"
          ? pending.revealed
            ? "Everyone signed in will see the Judges' Choice badge on the leaderboard."
            : "The badge disappears from the leaderboard."
          : pending?.eligible
            ? `${pending.title} drops its "Not prize-eligible" label and counts in the prize standings again.`
            : `${pending?.title} gets a "Not prize-eligible" label. Its raw votes stay; the leaderboard adds prize standings without it.`}
      </ConfirmDialog>
    </Card>
  );
}
