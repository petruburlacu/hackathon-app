"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { NumbersGrid } from "./VotingPulse";

export function HomeNumbers() {
  const pulse = useQuery(api.dashboard.pulse);
  if (!pulse || pulse.people === 0) return null;
  return (
    <section aria-label="Hackathon in numbers" className="mt-10">
      <h2 className="mb-4 text-center font-mono text-xl font-bold text-yellow-400 sm:text-2xl">
        📊 HACKATHON IN NUMBERS
      </h2>
      <NumbersGrid pulse={pulse} />
    </section>
  );
}
