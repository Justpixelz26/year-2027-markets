export const YEAR = 2027;
/** Calendar date in New York, where the providers in use set their deadlines. */
const NY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
/** A deadline of exactly midnight belongs to the day that just ended, so step back one second. */
export function deadlineDay(iso: string): string { return NY.format(new Date(Date.parse(iso) - 1000)); }

export type Verdict = { keep: true } | { keep: false; reason: string };
export interface Candidate { question: string; eventTitle: string; deadline: string | null; opensAt?: string | null; singleGame?: boolean; crypto?: boolean }

/** Decides on dates and wording, never on whether the title happens to contain "2027". */
export function about2027(c: Candidate): Verdict {
  if (!c.deadline) return { keep: false, reason: "No deadline given" };
  const day = deadlineDay(c.deadline);
  if (day < `${YEAR}-01-01`) return { keep: false, reason: "Closes before 2027" };
  if (day > `${YEAR}-12-31`) return { keep: false, reason: "Closes after 2027" };
  const text = `${c.question} ${c.eventTitle}`;
  // "before 2027" and "by 2027" are questions about 2026.
  if (/\b(before|by|prior to)\s+(the\s+)?(start of\s+)?2027\b(?!\s*[-–/])/i.test(text) && day <= `${YEAR}-01-31`) return { keep: false, reason: "Asks about 2026" };
  // "Top movie of 2026?" can settle in January 2027 and is still about 2026.
  const season = /\b2026\s*[-–/]\s*(20)?27\b/.test(text);
  if (/\b2026\b/.test(text) && !/\b2027\b/.test(text) && !season) return { keep: false, reason: "Asks about 2026" };
  if (/\bup or down\b/i.test(text)) return { keep: false, reason: "Short-term price round" };
  if (/\b(by|on) december \d{1,2}\b(?!,? ?20\d\d)/i.test(text) && day <= `${YEAR}-01-31`) return { keep: false, reason: "Asks about 2026" };
  // Dated crypto prices ("Bitcoin above ___ on January 4?") are what people come for, so they stay once the whole period is in 2027.
  if (c.crypto) return day <= `${YEAR}-01-31` && /\bdec(ember)?\.? \d{1,2} ?[-–]|\bweek of dec/i.test(text) ? { keep: false, reason: "Starts in 2026" } : { keep: true };
  // "December 29 - January 5" style rounds come and go weekly and say nothing about the year.
  if (/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2} ?[-–] ?((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? )?\d{1,2}\b/i.test(text)) return { keep: false, reason: "Weekly round" };
  if (c.singleGame) return { keep: false, reason: "Single game" };
  if (c.opensAt && Date.parse(c.deadline) - Date.parse(c.opensAt) < 10 * 864e5) return { keep: false, reason: "Open for under ten days" };
  return { keep: true };
}
