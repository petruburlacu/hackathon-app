import {
  CHECK_SECTIONS,
  CONCERN_LEVELS,
  CORE_CRITERIA,
  MAX_CORE_TOTAL,
} from "@/lib/judging";

const [, SOME, SERIOUS] = CONCERN_LEVELS;

// Shared by the public homepage and the judges' page so both always show the same rules.
export function JudgingCriteria() {
  return (
    <div className="space-y-4 text-sm text-gray-200">
      <p>
        Judges score every project from 1 to 5 on three criteria, each worth a
        third, for a score out of {MAX_CORE_TOTAL}:
      </p>
      <ul className="grid gap-3 md:grid-cols-3">
        {CORE_CRITERIA.map((criterion) => (
          <li
            key={criterion.key}
            className="rounded-lg border border-cyan-400/20 bg-black/30 p-3"
          >
            <p className="font-semibold text-yellow-300">{criterion.label}</p>
            <p className="mt-1 text-gray-300">{criterion.question}</p>
            <p className="mt-2 text-xs text-gray-400">
              <span className="text-green-300">5:</span> {criterion.levels[4]}
            </p>
          </li>
        ))}
      </ul>
      <p>
        {`Judges can then take points off with two optional checks, where a project is lacking: ${SOME.deduction} point for ${SOME.label.toLowerCase()}, ${SERIOUS.deduction} for a ${SERIOUS.label.toLowerCase()}. Each check takes off at most the amount shown.`}
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {CHECK_SECTIONS.map((section) => (
          <li
            key={section.key}
            className="rounded-lg border border-cyan-400/20 bg-black/30 p-3"
          >
            <p className="font-semibold text-yellow-300">
              {section.label} (up to −{section.maxDeduction})
            </p>
            <p className="mt-1 text-gray-300">
              {section.checks.map((check) => check.label).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-gray-400">
        The judges&apos; scores decide the Judges&apos; Choice award. 1st place
        goes to the project with the most points from everyone&apos;s 5-4-3-2-1
        ballot.
      </p>
    </div>
  );
}
