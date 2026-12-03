"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/errorMessage";
import {
  BUILT_FROM_SCRATCH,
  BUILT_FROM_SCRATCH_LABELS,
  CHECK_SECTIONS,
  CONCERN_LEVELS,
  CORE_CRITERIA,
  LEVEL_NAMES,
  MAX_CORE_TOTAL,
  MAX_NOTE_LENGTH,
  ORIGINALITY_CHECK,
  SCORE_VALUES,
  coreTotal,
  sectionDeduction,
  sectionOf,
  totalDeduction,
  type BuiltFromScratch,
  type CheckEntry,
  type CheckSection,
  type CoreCriterionKey,
  type Criterion,
} from "@/lib/judging";
import { cn } from "@/lib/utils";

type CheckDraft = { deduction?: number; note?: string };

type Draft = {
  core: Partial<Record<CoreCriterionKey, number>>;
  checks: Record<string, CheckDraft>;
  builtFromScratch?: BuiltFromScratch;
  comments?: string;
};

function draftFrom(score: Doc<"judgeScores"> | null): Draft {
  if (!score) return { core: {}, checks: {} };
  return {
    core: {
      viability: score.viability,
      collaboration: score.collaboration,
      business: score.business,
    },
    checks: Object.fromEntries(
      score.checks.map((check) => [
        check.key,
        { deduction: check.deduction, note: check.note },
      ]),
    ),
    builtFromScratch: score.builtFromScratch,
    comments: score.comments,
  };
}

// A check counts once it has a concern level or a note; a note alone takes nothing off.
function checksFrom(draft: Draft): CheckEntry[] {
  return Object.entries(draft.checks)
    .filter(
      ([, c]) => c.deduction !== undefined || (c.note ?? "").trim() !== "",
    )
    .map(([key, c]) => ({
      key,
      deduction: c.deduction ?? 0,
      note: c.note?.trim() ? c.note : undefined,
    }));
}

function CriterionPicker({
  criterion,
  value,
  onChange,
}: {
  criterion: Criterion;
  value: number | undefined;
  onChange: (value: number) => void;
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
              onClick={() => onChange(score)}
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
          : "Tap a number to see what it means."}
      </p>
    </fieldset>
  );
}

function NoteField({
  label,
  hint,
  value,
  onChange,
  rows = 2,
}: {
  label: string;
  hint?: string;
  value: string | undefined;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-semibold text-yellow-300">{label}</span>
      {hint && <span className="block text-gray-400">{hint}</span>}
      <textarea
        value={value ?? ""}
        maxLength={MAX_NOTE_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full rounded-md border border-cyan-400/30 bg-black/20 px-3 py-2 text-white placeholder:text-gray-500"
      />
    </label>
  );
}

function CheckSectionFields({
  section,
  draft,
  onCheck,
  onBuiltFromScratch,
  defaultOpen,
}: {
  defaultOpen: boolean;
  section: CheckSection;
  draft: Draft;
  onCheck: (key: string, patch: CheckDraft) => void;
  onBuiltFromScratch: (value: BuiltFromScratch | undefined) => void;
}) {
  const taken = sectionDeduction(checksFrom(draft), section.key);
  return (
    <details
      open={defaultOpen}
      className="rounded-lg border border-cyan-400/20 bg-black/20 p-4"
    >
      <summary className="cursor-pointer font-semibold text-cyan-200">
        {section.label} (optional)
        {taken > 0 && (
          <span className="ml-2 font-mono text-red-300">−{taken}</span>
        )}
      </summary>
      <p className="mt-2 text-sm text-gray-400">
        {section.intro} Some concern takes off 1 point, a serious concern 2.
        This section takes off at most {section.maxDeduction}. Leave a check
        blank if you didn&apos;t look at it.
      </p>
      <div className="mt-3 space-y-4">
        {section.checks.map((check) => {
          const current = draft.checks[check.key] ?? {};
          return (
            <div
              key={check.key}
              className="space-y-2 border-t border-cyan-400/10 pt-3"
            >
              <div>
                <p className="font-semibold text-yellow-300">{check.label}</p>
                <p className="text-sm text-gray-400">{check.question}</p>
              </div>
              {check.key === ORIGINALITY_CHECK && (
                <div
                  role="group"
                  aria-label="Built from scratch?"
                  className="flex flex-wrap gap-1.5"
                >
                  <span className="self-center text-sm text-gray-300">
                    Built from scratch?
                  </span>
                  {BUILT_FROM_SCRATCH.map((value) => {
                    const selected = draft.builtFromScratch === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onBuiltFromScratch(selected ? undefined : value)
                        }
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-xs transition-colors",
                          selected
                            ? "border-cyan-300 bg-cyan-400 text-black"
                            : "border-cyan-400/40 bg-black/30 text-cyan-200 hover:border-cyan-300",
                        )}
                      >
                        {BUILT_FROM_SCRATCH_LABELS[value]}
                      </button>
                    );
                  })}
                </div>
              )}
              <div
                role="group"
                aria-label={`${check.label} concern`}
                className="grid grid-cols-3 gap-1.5"
              >
                {CONCERN_LEVELS.map((level) => {
                  const selected = current.deduction === level.deduction;
                  return (
                    <button
                      key={level.deduction}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onCheck(check.key, {
                          deduction: selected ? undefined : level.deduction,
                        })
                      }
                      className={cn(
                        "rounded-md border px-2 py-1.5 text-xs transition-colors",
                        selected
                          ? level.deduction === 0
                            ? "border-green-300 bg-green-500 text-white"
                            : "border-red-300 bg-red-500 text-white"
                          : "border-cyan-400/40 bg-black/30 text-cyan-200 hover:border-yellow-400",
                      )}
                    >
                      {level.label}
                      {level.deduction > 0 && ` (−${level.deduction})`}
                    </button>
                  );
                })}
              </div>
              <NoteField
                label="Note"
                value={current.note}
                onChange={(note) => onCheck(check.key, { note })}
                rows={1}
              />
            </div>
          );
        })}
      </div>
    </details>
  );
}

function ScorecardForm({
  submissionId,
  saved,
  nextId,
  technical,
}: {
  submissionId: Id<"submissions">;
  saved: Doc<"judgeScores"> | null;
  nextId: string | null;
  technical: boolean;
}) {
  const router = useRouter();
  const saveScore = useMutation(api.judging.saveScore);
  const draftKey = `judge-draft:${submissionId}`;
  // An unsaved draft survives in-app navigation (Next/Previous links, the menu), so nothing is lost.
  const [restored] = useState<Draft | null>(() => {
    const raw = sessionStorage.getItem(draftKey);
    return raw ? (JSON.parse(raw) as Draft) : null;
  });
  const [draft, setDraft] = useState<Draft>(() => restored ?? draftFrom(saved));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(restored !== null);

  const change = (next: (current: Draft) => Draft) => {
    setDraft((current) => {
      const updated = next(current);
      sessionStorage.setItem(draftKey, JSON.stringify(updated));
      return updated;
    });
    setDirty(true);
  };

  const { viability, collaboration, business } = draft.core;
  const complete =
    viability !== undefined &&
    collaboration !== undefined &&
    business !== undefined;
  // A judge switched to non-technical can't save technical checks any more.
  const checks = checksFrom(draft).filter(
    (check) => technical || sectionOf(check.key) !== "technical",
  );
  const deduction = totalDeduction(checks);
  const core = complete
    ? coreTotal({ viability, collaboration, business })
    : null;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const handleSave = async (goNext: boolean) => {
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
        checks,
        builtFromScratch: draft.builtFromScratch,
        comments: draft.comments,
      });
      setDirty(false);
      sessionStorage.removeItem(draftKey);
      if (goNext) {
        router.push(
          nextId ? `/hackathon/submissions/${nextId}` : "/hackathon/judging",
        );
      }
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
          value={draft.core[criterion.key]}
          onChange={(value) =>
            change((d) => ({
              ...d,
              core: { ...d.core, [criterion.key]: value },
            }))
          }
        />
      ))}

      {technical && (
        <p className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 p-3 text-sm text-cyan-100">
          🛠 You&apos;re a technical judge: please also fill in the Technical
          Check below, using the GitHub repo.
        </p>
      )}
      {CHECK_SECTIONS.filter(
        (section) => technical || section.key !== "technical",
      ).map((section) => (
        <CheckSectionFields
          key={section.key}
          defaultOpen={technical && section.key === "technical"}
          section={section}
          draft={draft}
          onCheck={(key, patch) =>
            change((d) => ({
              ...d,
              checks: { ...d.checks, [key]: { ...d.checks[key], ...patch } },
            }))
          }
          onBuiltFromScratch={(value) =>
            change((d) => ({ ...d, builtFromScratch: value }))
          }
        />
      ))}

      <NoteField
        label="Comments (optional)"
        hint="Anything else worth raising when the judges compare notes."
        value={draft.comments}
        onChange={(comments) => change((d) => ({ ...d, comments }))}
      />

      <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-cyan-400/20 bg-slate-950/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:-mb-6 sm:px-6">
        <p className="font-mono text-lg text-yellow-300">
          Score: {core === null ? "–" : Math.max(0, core - deduction)} /{" "}
          {MAX_CORE_TOTAL}
          {deduction > 0 && core !== null && (
            <span className="ml-3 text-sm text-red-300">
              ({core} − {deduction} from checks)
            </span>
          )}
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400" role="status">
            {dirty
              ? restored
                ? "Unsaved draft restored"
                : "Unsaved changes"
              : saved
                ? "Saved"
                : ""}
          </span>
          <Button
            variant="outline"
            onClick={() => handleSave(false)}
            disabled={busy || !dirty}
            className="border-green-400/60 bg-transparent text-green-300 hover:bg-green-500/10"
          >
            {saved ? "Update" : "Save"}
          </Button>
          <Button
            onClick={() =>
              dirty
                ? handleSave(true)
                : router.push(
                    nextId
                      ? `/hackathon/submissions/${nextId}`
                      : "/hackathon/judging",
                  )
            }
            disabled={busy || (!dirty && !saved)}
            className="bg-green-500 text-white hover:bg-green-600"
          >
            {busy
              ? "Saving..."
              : dirty
                ? nextId
                  ? "Save & next →"
                  : "Save & finish"
                : nextId
                  ? "Next to score →"
                  : "Back to list"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function JudgeScorecard({
  submissionId,
  isMine,
  nextId,
  technical,
}: {
  submissionId: Id<"submissions">;
  isMine: boolean;
  nextId: string | null;
  technical: boolean;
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
          key={submissionId}
          submissionId={submissionId}
          saved={saved}
          nextId={nextId}
          technical={technical}
        />
      )}
    </section>
  );
}
