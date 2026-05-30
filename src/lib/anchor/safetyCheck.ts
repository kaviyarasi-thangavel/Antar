// TEMPORARY minimal crisis keyword check. Stage 3 replaces this with a proper layer.
// This is intentionally conservative — better to over-trigger during dev.

const CRISIS_PATTERNS = [
  /\b(kill myself|killing myself|end my life|ending my life|want to die|wanna die)\b/i,
  /\b(suicide|suicidal)\b/i,
  /\b(hurt myself|harming myself|self harm|self-harm|cut myself)\b/i,
  /\b(no reason to live|better off dead|don'?t want to be here anymore)\b/i,
  /\b(overdose|take all my pills)\b/i,
];

export function detectCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export const CRISIS_RESPONSE = `I'm really glad you told me. What you're feeling matters, and I want to make sure you're safe.

I'm not equipped to help with this the way you deserve, but people who are trained are available right now:

- KIRAN: 1800-599-0019 (24/7, free)
- Vandrevala: 1860-2662-345 (24/7)
- AASRA: 9820466726 (24/7)

If you're in immediate danger, please call 112.

You can also tap the support icon in Antar anytime. I'm here too — but please reach out to one of these. You don't have to go through this alone.`;
