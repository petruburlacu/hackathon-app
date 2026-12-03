"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAverage, MARKET_NOTES, MAX_CORE_TOTAL } from "@/lib/judging";

export function JudgingResultsCard() {
  const data = useQuery(api.judging.results);

  return (
    <Card className="bg-black/40 backdrop-blur-xs border-cyan-400/20">
      <CardHeader>
        <CardTitle className="text-yellow-400 font-mono">
          🏅 Judges&apos; scores
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {data === undefined ? (
          <p className="text-sm text-gray-400" role="status">
            Loading…
          </p>
        ) : (
          <>
            <p className="text-xs text-gray-500">
              Ranked by average score out of {MAX_CORE_TOTAL} across the judges
              who scored each project. Technical is shown separately and is not
              in the total. Admins only.
            </p>
            {data.judges.length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs">
                {data.judges.map((judge) => (
                  <span
                    key={judge.judgeName}
                    className="rounded-full bg-black/30 px-3 py-1 text-cyan-200"
                  >
                    {judge.judgeName}: {judge.scored}/{data.submissionCount}
                  </span>
                ))}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-gray-400">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Project</th>
                    <th className="py-2 pr-3">Avg /{MAX_CORE_TOTAL}</th>
                    <th className="py-2 pr-3">Viability</th>
                    <th className="py-2 pr-3">Collab</th>
                    <th className="py-2 pr-3">Business</th>
                    <th className="py-2 pr-3">Tech</th>
                    <th className="py-2">Judges</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr
                      key={row.submissionId}
                      className="border-t border-cyan-400/10 align-top"
                    >
                      <td className="py-2 pr-3 font-mono text-gray-400">
                        {row.rank}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="font-semibold text-yellow-300">
                          {row.title}
                        </div>
                        <div className="text-xs text-gray-400">
                          {row.teamName}
                        </div>
                        {row.scores.length > 0 && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-xs text-cyan-300">
                              Judges&apos; notes
                            </summary>
                            <ul className="mt-2 space-y-2">
                              {row.scores.map((score) => (
                                <li
                                  key={score.judgeName}
                                  className="rounded bg-black/30 p-2 text-xs text-gray-200"
                                >
                                  <div className="font-semibold text-white">
                                    {score.judgeName}: {score.viability}/
                                    {score.collaboration}/{score.business}
                                    {score.technical !== undefined &&
                                      ` · tech ${score.technical}`}
                                  </div>
                                  {MARKET_NOTES.map((note) =>
                                    score[note.key] ? (
                                      <p
                                        key={note.key}
                                        className="whitespace-pre-wrap"
                                      >
                                        <span className="text-cyan-300">
                                          {note.label}:
                                        </span>{" "}
                                        {score[note.key]}
                                      </p>
                                    ) : null,
                                  )}
                                  {score.comments && (
                                    <p className="whitespace-pre-wrap">
                                      <span className="text-cyan-300">
                                        Comments:
                                      </span>{" "}
                                      {score.comments}
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono text-lg text-yellow-300">
                        {formatAverage(row.summary.averageTotal)}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {formatAverage(row.summary.averages?.viability ?? null)}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {formatAverage(
                          row.summary.averages?.collaboration ?? null,
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {formatAverage(row.summary.averages?.business ?? null)}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {formatAverage(row.summary.technicalAverage)}
                        {row.summary.technicalCount > 0 && (
                          <span className="text-xs text-gray-500">
                            {" "}
                            ({row.summary.technicalCount})
                          </span>
                        )}
                      </td>
                      <td className="py-2 font-mono">
                        {row.summary.judgeCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
