export type WordCandidate = {
  id: string;
  arabic: string;
  arabicScript: string;
  hebrew: string;
  sourceImage: string;
  approved: boolean;
};

export type SavedStory = {
  id: string;
  arabic: string;
  hebrew: string;
  createdAt: string;
  wordCount: number;
};

export type DraftPair = {
  id: string;
  arabic: string;
  hebrew: string;
};

export type NormalizedEntry = {
  hebrewLetters: string;
  arabicScript: string;
  hebrewMeaning: string;
  confidence: "high" | "medium" | "low";
  needsClarification: boolean;
  clarificationQuestion: string;
  originalArabicCandidate: string;
  originalHebrewMeaning: string;
  note: string;
};

export type ClarificationEntry = NormalizedEntry & {
  id: string;
  editedArabicCandidate: string;
  editedHebrewMeaning: string;
};

export type Stage =
  | "home"
  | "upload"
  | "manual"
  | "manageWords"
  | "savedStories"
  | "createStory"
  | "morePictures"
  | "clarify"
  | "confirm"
  | "story";

export type StoryText = {
  arabic: string;
  hebrew: string;
};

export type WordSentence = {
  arabic: string;
  hebrew: string;
};
