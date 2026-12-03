export type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function timeLeft(until: number, now: number): TimeLeft {
  const ms = Math.max(0, until - now);
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor((ms % 86_400_000) / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
    seconds: Math.floor((ms % 60_000) / 1000),
  };
}

export function turnoutPercent(voters: number, people: number): number {
  if (people <= 0) return 0;
  return Math.min(100, Math.round((voters / people) * 100));
}

// The next round-number goal above the current turnout, so the bar always has something to chase.
export function nextMilestone(percent: number): number | null {
  const goal = [25, 50, 75, 100].find((m) => percent < m);
  return goal ?? null;
}

export function turnoutCheer(percent: number): string {
  if (percent >= 75) return "Incredible turnout. Legends. 🏆";
  if (percent >= 50) return "Over half of us have voted! 🔥";
  if (percent >= 25) return "A quarter of the way there. Keep it coming! 💪";
  if (percent > 0) return "The first votes are in. Don't be shy! 👀";
  return "No votes yet. Be the first! 🥇";
}

export function pointsLeft(given: readonly number[]): number {
  const total = 5 + 4 + 3 + 2 + 1;
  return total - given.reduce((sum, p) => sum + p, 0);
}
