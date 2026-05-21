import { clsx, type ClassValue } from "clsx";
import type { ScoreBand } from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function scoreBand(score: number | null): ScoreBand {
  if (score === null) return "waiting";
  if (score >= 85) return "strong";
  if (score >= 70) return "good";
  if (score >= 55) return "partial";
  if (score >= 35) return "weak";
  return "critical";
}

export function scoreBandLabel(score: number | null): string {
  if (score === null) return "Not connected";
  if (score >= 85) return "Strong";
  if (score >= 70) return "Good";
  if (score >= 55) return "Partial";
  if (score >= 35) return "Weak";
  return "Critical";
}

export function formatDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
