import { DraftPair } from "../types";
import { newId } from "./ids";

const hebrewToArabicLetters: Record<string, string> = {
  "א": "ا",
  "ב": "ب",
  "ג": "ج",
  "ד": "د",
  "ה": "ه",
  "ו": "و",
  "ז": "ز",
  "ח": "ح",
  "ט": "ط",
  "י": "ي",
  "כ": "ك",
  "ך": "ك",
  "ל": "ل",
  "מ": "م",
  "ם": "م",
  "נ": "ن",
  "ן": "ن",
  "ס": "س",
  "ע": "ع",
  "פ": "ف",
  "ף": "ف",
  "צ": "ص",
  "ץ": "ص",
  "ק": "ق",
  "ר": "ر",
  "ש": "ش",
  "ת": "ت",
};

export function splitPluralShortcut(value: string) {
  return value
    .split(/\s+(?:ר|\(ר\))\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function expandPluralShortcut(arabic: string, hebrew: string): DraftPair[] {
  const arabicParts = splitPluralShortcut(arabic);
  const hebrewParts = splitPluralShortcut(hebrew);

  if (arabicParts.length > 1 && hebrewParts.length > 1) {
    return arabicParts.slice(0, hebrewParts.length).map((arabicPart, index) => ({
      id: newId("draft"),
      arabic: arabicPart,
      hebrew: hebrewParts[index],
    }));
  }

  return [{ id: newId("draft"), arabic, hebrew }];
}

export function parsePairs(text: string): DraftPair[] {
  return text
    .split(/\n+/)
    .map((line) =>
      line
        .trim()
        .replace(/^[.\s\d,]+/, "")
        .replace(/[|[\]{}]/g, "")
        .replace(/\s+/g, " "),
    )
    .filter(Boolean)
    .flatMap((line) => {
      const parts = line.split(/\s*(?:-|–|—|=|:|\t)\s*/);
      const arabic = parts[0]?.trim() ?? "";
      const hebrew = parts.slice(1).join(" - ").trim();

      return expandPluralShortcut(arabic, hebrew);
    })
    .filter((pair) => pair.arabic || pair.hebrew);
}

export function toArabicScript(hebrewLetters: string) {
  return hebrewLetters
    .trim()
    .replace(/ג'/g, "غ")
    .replace(/ח'/g, "خ")
    .replace(/ד'/g, "ذ")
    .replace(/ת'/g, "ث")
    .replace(/צ'/g, "ض")
    .split("")
    .map((char) => hebrewToArabicLetters[char] ?? char)
    .join("");
}

export function emptyDraftPair(): DraftPair {
  return { id: newId("draft"), arabic: "", hebrew: "" };
}
