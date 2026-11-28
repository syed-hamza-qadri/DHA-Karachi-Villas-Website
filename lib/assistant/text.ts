// Small text helpers (pure, no server imports).

/** Visitor text as the assistant sees it: normal letters, no control characters, one space between words, at most 500 characters. */
export function cleanInput(input: unknown): string {
  return String(input ?? "")
    .normalize("NFKC")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500)
}

/** Phone numbers, emails and ID card numbers are masked before a question is saved. */
export function maskPersonal(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b\d{5}[- ]?\d{7}[- ]?\d\b/g, "[id number]")
    .replace(/(?:\+?\d[\s().-]?){8,}\d/g, "[number]")
}

const ROMAN_URDU = /\b(kya|kia|hai|hain|nahi|nahin|haan|han|ji|aap|ap|mujhe|mujhay|mera|meri|humein|hamein|chahiye|chahie|chaahiye|dikhao|dikhaye|dikhaiye|batao|bataye|bataiye|bataen|batayein|kitna|kitne|kitni|kahan|kahaan|kab|kaun|kyun|kyon|ghar|makan|kothi|zameen|jaidad|kiraya|kiraye|bech|bechna|beche|khareed|khareedna|qeemat|kimat|rate|salam|assalam|shukriya|meherbani|karna|karni|karein|kijiye|krdo|kardo|wala|wali|mein|main|se|ka|ki|ke|ko|aur|ya|bhi|sirf|abhi|baad|pehle|lekin|magar|agar|toh|to)\b/gi
const URDU_SCRIPT = /[؀-ۿ]/

/** "ur" for Roman Urdu or Urdu script, otherwise "en". */
export function detectLang(text: string): "en" | "ur" {
  if (URDU_SCRIPT.test(text)) return "ur"
  const hits = (text.match(ROMAN_URDU) || []).length
  const words = text.split(/\s+/).filter(Boolean).length
  return hits >= 2 || (words <= 3 && hits >= 1 && /\b(kya|kitna|kitne|kitni|kahan|chahiye|batao|dikhao|salam|assalam|shukriya)\b/i.test(text)) ? "ur" : "en"
}

export const wordsOf = (text: string): string[] => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9؀-ۿ]+/).filter(Boolean)

export const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`)
