import { StoryText, WordCandidate } from "../types";

export function pickConstantWords(words: WordCandidate[], constants: WordCandidate[], variant: number) {
  const lessonKeys = new Set(words.map((word) => `${word.arabicScript}|${word.hebrew}`));
  const available = constants.filter((word) => !lessonKeys.has(`${word.arabicScript}|${word.hebrew}`));
  const count = Math.min(available.length, Math.max(0, Math.ceil(words.length / 4)));

  if (!count) return [];

  return Array.from({ length: count }, (_, index) => available[(variant + index) % available.length]);
}

export function makeFallbackStory(words: WordCandidate[], variant: number, constants: WordCandidate[]): StoryText {
  const openers = ["اليوم", "الصبح", "بعدين"];
  const closers = ["وخلص.", "بس هيك.", "ورجعنا."];
  const selectedConstants = pickConstantWords(words, constants, variant);
  const wordsOnly = [...words, ...selectedConstants].map((word) => word.arabicScript).filter(Boolean);
  const meaningsOnly = [
    ...words.map((word) => word.hebrew),
    ...selectedConstants.map((word) => word.hebrew),
  ].filter(Boolean);
  const separator = variant % 2 === 0 ? "، " : " و";

  return {
    arabic: `${openers[variant % openers.length]} ${wordsOnly.join(separator)} ${closers[variant % closers.length]}`,
    hebrew: `היום: ${meaningsOnly.join(", ")}.`,
  };
}

export function revokeObjectUrl(url: string) {
  if (url) URL.revokeObjectURL(url);
}
