"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/errorMessage";
import {
  CORE_CRITERIA,
  LEVEL_NAMES,
  MARKET_NOTES,
  MAX_CORE_TOTAL,
  MAX_NOTE_LENGTH,
  SCORE_VALUES,
  TECHNICAL_CRITERION,
  type Criterion,
  type CriterionKey,
  type MarketNoteKey,
} from "@/lib/judging";
import { cn } from "@/lib/utils";

type Draft = Partial<Record<CriterionKey, number>> &
  Partial<Record<MarketNoteKey | "comments", string>>;

function draftFrom(score: Doc<"judgeScores"> | null): Draft {
  if (!score) return {};
  return {
    viability: score.viability,
    collaboration: score.collaboration,
    business: score.business,
    technical: score.technical,
    marketDifferentiation: score.marketDifferentiation,
    strategicWorthiness: score.strategicWorthiness,
    buildVsBuy: score.buildVsBuy,
    comments: score.comments,
  };
}

function CriterionPicker({
  criterion,
  value,
  onChange,
  optional,
}: {
  criterion: Criterion;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  optional?: boolean;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold text-yellow-300">
        {criterion.label}
      </legend>
      <p className="text-sm text-gray-300">{criterion.question}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {SCORE_VALUES.map((score) => {
          const selected = value === score;
          return (
            <button
              key={score}
              type="button"
              aria-pressed={selected}
              aria-label={`${score}, ${LEVEL_NAMES[score - 1]}`}
              title={criterion.levels[score - 1]}
              onClick={() => onChange(selected && optional ? undefined : score)}
              className={cn(
                "flex h-14 flex-col items-center justify-center rounded-lg border font-mono transition-colors",
                selected
                  ? "border-yellow-300 bg-yellow-400 text-black"
                  : "border-cyan-400/40 bg-black/30 text-cyan-200 hover:border-yellow-400 hover:text-yellow-300",
              )}
            >
              <span className="text-lg font-bold leading-none">{score}</span>
              <span className="mt-1 hidden text-[10px] leading-none sm:block">
                {LEVEL_NAMES[score - 1]}
              </span>
            </button>
          );
        })}
      </div>
      <p className="min-h-5 text-sm text-cyan-100">
        {value !== undefined
          ? `${value} – ${LEVEL_NAMES[value - 1]}: ${criterion.levels[value - 1]}`
          : optional
            ? "Not scored. Leave it empty if it's outside your expertise."
            : "Pick a score. Hover a number to see what it means."}
      </p>
    </fieldset>
  );
}

function NoteField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-semibold text-yellow-300">{label}</span>
      <span className="block text-gray-400">{hint}</span>
      <textarea
        value={value ?? ""}
        maxLength={MAX_NOTE_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="w-full rounded-md border border-cyan-400/30 bg-black/20 px-3 py-2 text-white placeholder:text-gray-500"
      />
    </label>
  );
}

function ScorecardForm({
  submissionId,
  saved,
}: {
  submissionId: Id<"submissions">;
  saved: Doc<"judgeScores"> | null;
}) {
  const saveScore = useMutation(api.judging.saveScore);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(saved));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const update = (patch: Draft) => {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
  };

  const { viability, collaboration, business } = draft;
  const complete =
    viability !== undefined &&
    collaboration !== undefined &&
    business !== undefined;
  const total = complete ? viability + collaboration + business : null;

  const handleSave = async () => {
    if (!complete) {
      toast.error("Score all three criteria before saving");
      return;
    }
    setBusy(true);
    try {
      await saveScore({
        submissionId,
        viability,
        collaboration,
        business,
        technical: draft.technical,
        marketDifferentiation: draft.marketDifferentiation,
        strategicWorthiness: draft.strategicWorthiness,
        buildVsBuy: draft.buildVsBuy,
        comments: draft.comments,
      });
      setDirty(false);
      toast.success("Score saved");
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't save your score"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {CORE_CRITERIA.map((criterion) => (
        <CriterionPicker
          key={criterion.key}
          criterion={criterion}
          value={draft[criterion.key]}
          onChange={(value) => update({ [criterion.key]: value })}
        />
      ))}

      <div className="rounded-lg border border-cyan-400/20 bg-black/20 p-4">
        <CriterionPicker
          criterion={TECHNICAL_CRITERION}
          value={draft.technical}
          onChange={(value) => update({ technical: value })}
          optional
        />
        <p className="mt-2 text-xs text-gray-400">
          Not part of the score out of {MAX_CORE_TOTAL}. Tap your score again to
          clear it.
        </p>
      </div>

      <details className="rounded-lg border border-cyan-400/20 bg-black/20 p-4">
        <summary className="cursor-pointer font-semibold text-cyan-200">
          Competitor / market check (optional, not scored)
        </summary>
        <p className="mt-2 text-sm text-gray-400">
          Notes to inform discussion, tie-breakers and which ideas go forward as
          a PoC.
        </p>
        <div className="mt-3 space-y-3">
          {MARKET_NOTES.map((note) => (
            <NoteField
              key={note.key}
              label={note.label}
              hint={note.question}
              value={draft[note.key]}
              onChange={(value) => update({ [note.key]: value })}
            />
          ))}
        </div>
      </details>

      <NoteField
        label="Comments (optional)"
        hint="Anything else worth raising when the judges compare notes."
        value={draft.comments}
        onChange={(value) => update({ comments: value })}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/20 pt-4">
        <p className="font-mono text-lg text-yellow-300">
          Score: {total ?? "–"} / {MAX_CORE_TOTAL}
          {draft.technical !== undefined && (
            <span className="ml-3 text-sm text-cyan-200">
              Technical: {draft.technical} / 5
            </span>
          )}
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400" role="status">
            {dirty ? "Unsaved changes" : saved ? "Saved" : ""}
          </span>
          <Button
            onClick={handleSave}
            disabled={busy || !dirty}
            className="bg-green-500 text-white hover:bg-green-600"
          >
            {busy ? "Saving..." : saved ? "Update score" : "Save score"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function JudgeScorecard({
  submissionId,
  isMine,
}: {
  submissionId: Id<"submissions">;
  isMine: boolean;
}) {
  const saved = useQuery(api.judging.myScore, { submissionId });

  return (
    <section
      aria-label="Judge scorecard"
      className="space-y-4 rounded-xl border border-purple-400/40 bg-black/50 p-4 sm:p-6"
    >
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-yellow-400">
          ⚖️ Judge scorecard
        </h2>
        <p className="text-sm text-gray-300">
          Private: only you and the organisers see your scores and notes.
        </p>
      </header>
      {isMine ? (
        <p className="text-cyan-200">You can&apos;t judge your own team.</p>
      ) : saved === undefined ? (
        <p className="text-gray-400" role="status">
          Loading your scorecard…
        </p>
      ) : (
        <ScorecardForm
          key={saved?._id ?? "new"}
          submissionId={submissionId}
          saved={saved}
        />
      )}
    </section>
  );
}
