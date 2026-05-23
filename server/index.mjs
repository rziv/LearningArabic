import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 8787);
const model = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "..", "data");
const audioDir = path.join(dataDir, "audio");
const constantWordsPath = path.join(dataDir, "constant-words.json");
const storiesPath = path.join(dataDir, "stories.json");
const wordSentencesPath = path.join(dataDir, "word-sentences.json");

app.use(express.json({ limit: "2mb" }));
app.use("/audio-cache", express.static(audioDir));

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

async function readConstantWords() {
  if (!existsSync(constantWordsPath)) return [];

  const raw = await readFile(constantWordsPath, "utf8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeConstantWords(words) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(constantWordsPath, `${JSON.stringify(words, null, 2)}\n`, "utf8");
}

function cleanWord(word) {
  return {
    id: String(word.id || randomUUID()),
    arabic: String(word.arabic || "").trim(),
    arabicScript: String(word.arabicScript || "").trim(),
    hebrew: String(word.hebrew || "").trim(),
    sourceImage: String(word.sourceImage || "constant words"),
    approved: true,
  };
}

function normalizeWordKey(value) {
  return String(value || "")
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function getWordKey(word) {
  const normalizedArabicScript = normalizeWordKey(word.arabicScript);
  if (normalizedArabicScript) return `arabic-script:${normalizedArabicScript}`;

  return `fallback:${normalizeWordKey(word.arabic)}|${normalizeWordKey(word.hebrew)}`;
}

function mergeConstantWords(existing, incoming) {
  const byKey = new Map();

  [...existing, ...incoming].map(cleanWord).forEach((word) => {
    if (!word.arabicScript || !word.hebrew) return;
    const key = getWordKey(word);
    if (!byKey.has(key)) {
      byKey.set(key, word);
    }
  });

  return [...byKey.values()];
}

async function readStories() {
  if (!existsSync(storiesPath)) return [];

  const raw = await readFile(storiesPath, "utf8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeStories(stories) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(storiesPath, `${JSON.stringify(stories, null, 2)}\n`, "utf8");
}

function cleanStory(story) {
  return {
    id: String(story.id || randomUUID()),
    arabic: String(story.arabic || "").trim(),
    hebrew: String(story.hebrew || "").trim(),
    createdAt: String(story.createdAt || new Date().toISOString()),
    wordCount: Number(story.wordCount || 0),
  };
}

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          hebrewLetters: { type: "string" },
          arabicScript: { type: "string" },
          hebrewMeaning: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
          needsClarification: { type: "boolean" },
          clarificationQuestion: { type: "string" },
          originalArabicCandidate: { type: "string" },
          originalHebrewMeaning: { type: "string" },
          note: { type: "string" },
        },
        required: [
          "hebrewLetters",
          "arabicScript",
          "hebrewMeaning",
          "confidence",
          "needsClarification",
          "clarificationQuestion",
          "originalArabicCandidate",
          "originalHebrewMeaning",
          "note",
        ],
      },
    },
  },
  required: ["entries"],
};

const storySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    arabic: { type: "string" },
    hebrew: { type: "string" },
    usedRequiredWordIds: { type: "array", items: { type: "string" } },
    missingRequiredWordIds: { type: "array", items: { type: "string" } },
  },
  required: ["arabic", "hebrew", "usedRequiredWordIds", "missingRequiredWordIds"],
};

const wordSentenceSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    arabic: { type: "string" },
    hebrew: { type: "string" },
  },
  required: ["arabic", "hebrew"],
};

function cacheKey(...parts) {
  return createHash("sha256").update(parts.map((part) => String(part || "")).join("|")).digest("hex");
}

function audioUrlForKey(key) {
  return `/audio-cache/${key}.mp3`;
}

async function readWordSentences() {
  if (!existsSync(wordSentencesPath)) return {};

  const raw = await readFile(wordSentencesPath, "utf8");
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

async function writeWordSentences(sentences) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(wordSentencesPath, `${JSON.stringify(sentences, null, 2)}\n`, "utf8");
}

async function ensureSpeechAudio({ key, input, instructions }) {
  const audioPath = path.join(audioDir, `${key}.mp3`);

  if (existsSync(audioPath)) {
    return audioUrlForKey(key);
  }

  if (!client) {
    const error = new Error("OPENAI_API_KEY is not configured.");
    error.status = 503;
    throw error;
  }

  await mkdir(audioDir, { recursive: true });
  const speech = await client.audio.speech.create({
    model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
    voice: process.env.OPENAI_TTS_VOICE || "alloy",
    input,
    instructions,
    response_format: "mp3",
  });

  await writeFile(audioPath, Buffer.from(await speech.arrayBuffer()));
  return audioUrlForKey(key);
}

function normalizeArabicForMatch(value) {
  return String(value || "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

function getMissingRequiredWordIds(story, requiredWords) {
  const normalizedStory = normalizeArabicForMatch(story?.arabic);

  return requiredWords
    .filter((word) => {
      const requiredArabic = normalizeArabicForMatch(word.arabicScript);
      return requiredArabic && !normalizedStory.includes(requiredArabic);
    })
    .map((word) => String(word.id));
}

function getStoryPrompt(retryFeedback = "") {
  return (
    "You are a spoken Arabic teacher, teaching the Levantine dialect to students who are new to the language by providing stories for a given vocabulary. " +
    "Write stories that are emotionally engaging or funny so the student has a better chance to like them and remember the words. " +
    "Hard requirements: " +
    "1. Use EVERY required word exactly as provided in arabicScript at least once in the Arabic story. " +
    "2. Do not omit any required word. If there are many required words, write more short sentences rather than dropping words. " +
    "3. The story must have a simple plot: one named person, a goal, a small problem, and a clear ending. " +
    "4. Prefer optional support words only when they help the plot. Use only a few support words. " +
    "5. Add only very simple common connector words when necessary. " +
    "6. The arabic field must contain Arabic script only, with no Hebrew words and no vocabulary list. " +
    "7. The hebrew field must be a natural Hebrew translation of the whole story. " +
    "Before returning, verify every required id is present in the Arabic story. " +
    "Put all required ids that appear in usedRequiredWordIds. missingRequiredWordIds should be empty unless you truly failed to include a required word. " +
    "If a required word feels awkward, still include it naturally in the plot. " +
    retryFeedback
  );
}

function splitPluralShortcut(value) {
  return String(value || "")
    .split(/\s+(?:ר|\(ר\))\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function fallbackNormalize(candidates) {
  return {
    entries: candidates.flatMap((candidate) => {
      const arabicParts = splitPluralShortcut(candidate.arabic);
      const hebrewParts = splitPluralShortcut(candidate.hebrew);

      if (arabicParts.length > 1 && hebrewParts.length > 1) {
        return arabicParts.slice(0, hebrewParts.length).map((part, index) => ({
          hebrewLetters: part,
          arabicScript: "",
          hebrewMeaning: hebrewParts[index],
          confidence: "low",
          needsClarification: true,
          clarificationQuestion: "OpenAI is not available. Please confirm the Hebrew meaning so Arabic can be validated.",
          originalArabicCandidate: part,
          originalHebrewMeaning: hebrewParts[index],
          note: "OpenAI validation is unavailable; split locally and needs user correction.",
        }));
      }

      return {
        hebrewLetters: candidate.arabic || "",
        arabicScript: "",
        hebrewMeaning: candidate.hebrew || "",
        confidence: "low",
        needsClarification: true,
        clarificationQuestion: "OpenAI is not available. Please confirm the Hebrew meaning so Arabic can be validated.",
        originalArabicCandidate: candidate.arabic || "",
        originalHebrewMeaning: candidate.hebrew || "",
        note: "OpenAI validation is unavailable; needs user correction.",
      };
    }),
  };
}

async function createVocabularyResponse(candidates, useWebSearch) {
  return client.responses.create({
    model,
    input: [
      {
        role: "system",
        content:
          "You are a Palestinian Arabic vocabulary validator for Hebrew-speaking learners. " +
          "Given OCR candidates where Arabic words are written in Hebrew letters and meanings are in Hebrew, return real spoken Palestinian Arabic entries. " +
          "Use the Hebrew meaning as the primary source of truth. Correct OCR mistakes and wrong Arabic words according to the Hebrew meaning. " +
          "If a candidate contains a standalone ר or (ר) between words, treat it as a singular/plural shortcut and split into separate entries, pairing singular with singular meaning and plural with plural meaning. " +
          "Return ONLY words that are real, common spoken Palestinian Arabic or clearly-used Levantine Arabic for the Hebrew meaning. " +
          "Do not transliterate guesses. Do not invent words. Do not return an Arabic-looking spelling unless you are confident it is a real word for that meaning. " +
          "If the OCR Arabic candidate is wrong but the Hebrew meaning is clear, ignore the OCR candidate and provide the best common spoken Arabic match. " +
          "Use needsClarification=true only when the Hebrew meaning itself is unclear, too broad, contradictory, or impossible to map to a single useful learner vocabulary word. " +
          "When needsClarification=true, leave hebrewLetters and arabicScript empty, and ask a short practical clarificationQuestion in Hebrew. " +
          "If needsClarification=false, hebrewLetters and arabicScript must both be filled with the correct Arabic word. " +
          "Return the original candidate fields too so the UI can ask for clarification without losing context.",
      },
      {
        role: "user",
        content: JSON.stringify({ candidates }, null, 2),
      },
    ],
    tools: useWebSearch ? [{ type: "web_search_preview" }] : undefined,
    text: {
      format: {
        type: "json_schema",
        name: "palestinian_vocabulary_entries",
        strict: true,
        schema,
      },
    },
  });
}

app.post("/api/normalize-words", async (req, res) => {
  const candidates = Array.isArray(req.body?.candidates) ? req.body.candidates : [];

  if (!candidates.length) {
    return res.status(400).json({ error: "No candidates provided." });
  }

  if (!client) {
    return res.status(503).json({
      error: "OPENAI_API_KEY is not configured.",
      ...fallbackNormalize(candidates),
    });
  }

  try {
    let response;
    try {
      response = await createVocabularyResponse(candidates, true);
    } catch (error) {
      console.warn("OpenAI web search validation failed; retrying without web search.", error?.message);
      response = await createVocabularyResponse(candidates, false);
    }

    return res.json(JSON.parse(response.output_text));
  } catch (error) {
    console.error("OpenAI vocabulary validation failed.", error);
    return res.status(502).json({
      error: "OpenAI vocabulary validation failed.",
      ...fallbackNormalize(candidates),
    });
  }
});

app.get("/api/constant-words", async (_req, res) => {
  try {
    return res.json({ words: await readConstantWords() });
  } catch (error) {
    console.error("Failed to read constant words.", error);
    return res.status(500).json({ error: "Failed to read constant words." });
  }
});

app.post("/api/constant-words", async (req, res) => {
  const words = Array.isArray(req.body?.words) ? req.body.words : [];

  try {
    const existing = await readConstantWords();
    const merged = mergeConstantWords(existing, words);
    await writeConstantWords(merged);
    return res.json({ words: merged });
  } catch (error) {
    console.error("Failed to save constant words.", error);
    return res.status(500).json({ error: "Failed to save constant words." });
  }
});

app.delete("/api/constant-words/:id", async (req, res) => {
  try {
    const existing = await readConstantWords();
    const remaining = existing.filter((word) => word.id !== req.params.id);
    await writeConstantWords(remaining);
    return res.json({ words: remaining });
  } catch (error) {
    console.error("Failed to delete constant word.", error);
    return res.status(500).json({ error: "Failed to delete constant word." });
  }
});

app.get("/api/stories", async (_req, res) => {
  try {
    return res.json({ stories: await readStories() });
  } catch (error) {
    console.error("Failed to read stories.", error);
    return res.status(500).json({ error: "Failed to read stories." });
  }
});

app.post("/api/stories", async (req, res) => {
  const story = cleanStory(req.body?.story || {});

  if (!story.arabic || !story.hebrew) {
    return res.status(400).json({ error: "Story must include Arabic and Hebrew text." });
  }

  try {
    const existing = await readStories();
    const duplicate = existing.some((item) => item.arabic === story.arabic && item.hebrew === story.hebrew);
    const stories = duplicate ? existing : [story, ...existing];
    await writeStories(stories);
    return res.json({ stories });
  } catch (error) {
    console.error("Failed to save story.", error);
    return res.status(500).json({ error: "Failed to save story." });
  }
});

app.delete("/api/stories/:id", async (req, res) => {
  try {
    const existing = await readStories();
    const remaining = existing.filter((story) => story.id !== req.params.id);
    await writeStories(remaining);
    return res.json({ stories: remaining });
  } catch (error) {
    console.error("Failed to delete story.", error);
    return res.status(500).json({ error: "Failed to delete story." });
  }
});

app.post("/api/generate-story", async (req, res) => {
  const requiredWords = Array.isArray(req.body?.requiredWords) ? req.body.requiredWords : [];
  const supportWords = Array.isArray(req.body?.supportWords) ? req.body.supportWords : [];

  if (!requiredWords.length) {
    return res.status(400).json({ error: "Choose at least one word for the story." });
  }

  try {
    let story = null;
    let missingRequiredWordIds = [];

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const retryFeedback =
        attempt === 0 || !missingRequiredWordIds.length
          ? ""
          : ` Previous attempt missed these required word ids: ${missingRequiredWordIds.join(", ")}. Rewrite the story and include their exact arabicScript forms.`;

      const response = await client.responses.create({
        model,
        input: [
          {
            role: "system",
            content: getStoryPrompt(retryFeedback),
          },
          {
            role: "user",
            content: JSON.stringify({ requiredWords, supportWords }, null, 2),
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "minimal_palestinian_story",
            strict: true,
            schema: storySchema,
          },
        },
      });

      story = JSON.parse(response.output_text);
      missingRequiredWordIds = getMissingRequiredWordIds(story, requiredWords);

      story.usedRequiredWordIds = requiredWords
        .map((word) => String(word.id))
        .filter((id) => !missingRequiredWordIds.includes(id));
      story.missingRequiredWordIds = missingRequiredWordIds;

      if (!missingRequiredWordIds.length) {
        return res.json(story);
      }
    }

    return res.status(502).json({
      error: "OpenAI could not create a story containing every selected word. Try selecting fewer words or create another story.",
      missingRequiredWordIds,
      missingRequiredWords: requiredWords
        .filter((word) => missingRequiredWordIds.includes(String(word.id)))
        .map((word) => ({
          id: String(word.id),
          arabicScript: String(word.arabicScript || ""),
          hebrew: String(word.hebrew || ""),
        })),
      story,
    });
  } catch (error) {
    console.error("OpenAI story generation failed.", error);
    return res.status(502).json({ error: "OpenAI story generation failed." });
  }
});

app.post("/api/word-audio", async (req, res) => {
  const word = cleanWord(req.body?.word || {});

  if (!word.arabicScript) {
    return res.status(400).json({ error: "Word must include Arabic script." });
  }

  try {
    const key = cacheKey("word", word.arabicScript, word.hebrew);
    const audioUrl = await ensureSpeechAudio({
      key,
      input: word.arabicScript,
      instructions: "Pronounce this spoken Levantine Arabic word clearly, once, at a natural teacher pace.",
    });

    return res.json({ audioUrl, cached: existsSync(path.join(audioDir, `${key}.mp3`)) });
  } catch (error) {
    console.error("OpenAI word audio failed.", error);
    return res.status(error.status || 502).json({ error: error.message || "OpenAI word audio failed." });
  }
});

app.post("/api/word-sentence-audio", async (req, res) => {
  const word = cleanWord(req.body?.word || {});

  if (!word.arabicScript || !word.hebrew) {
    return res.status(400).json({ error: "Word must include Arabic script and Hebrew meaning." });
  }

  if (!client) {
    return res.status(503).json({ error: "OPENAI_API_KEY is not configured." });
  }

  try {
    const key = cacheKey("sentence", word.arabicScript, word.hebrew);
    const sentenceCache = await readWordSentences();
    let sentence = sentenceCache[key];

    if (!sentence?.arabic || !sentence?.hebrew) {
      if (!client) {
        return res.status(503).json({ error: "OPENAI_API_KEY is not configured." });
      }

      const response = await client.responses.create({
        model,
        input: [
          {
            role: "system",
            content:
              "You are a spoken Arabic teacher for new learners of the Levantine dialect. " +
              "Create one short, natural spoken Levantine Arabic sentence that includes the exact required Arabic word. " +
              "Make it a little emotional or funny when possible, but keep it simple. " +
              "The arabic field must be Arabic script only. The hebrew field must be a natural Hebrew translation.",
          },
          {
            role: "user",
            content: JSON.stringify(
              {
                requiredArabicWord: word.arabicScript,
                arabicInHebrewLetters: word.arabic,
                hebrewMeaning: word.hebrew,
              },
              null,
              2,
            ),
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "word_practice_sentence",
            strict: true,
            schema: wordSentenceSchema,
          },
        },
      });

      sentence = JSON.parse(response.output_text);
      sentenceCache[key] = sentence;
      await writeWordSentences(sentenceCache);
    }

    const audioUrl = await ensureSpeechAudio({
      key,
      input: sentence.arabic,
      instructions: "Read this spoken Levantine Arabic sentence clearly, warmly, and at a natural teacher pace.",
    });

    return res.json({ ...sentence, audioUrl });
  } catch (error) {
    console.error("OpenAI word sentence audio failed.", error);
    return res.status(error.status || 502).json({ error: error.message || "OpenAI word sentence audio failed." });
  }
});

app.post("/api/story-audio", async (req, res) => {
  const text = String(req.body?.text || "").trim();

  if (!text) {
    return res.status(400).json({ error: "No text provided." });
  }

  if (!client) {
    return res.status(503).json({ error: "OPENAI_API_KEY is not configured." });
  }

  try {
    const speech = await client.audio.speech.create({
      model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
      voice: process.env.OPENAI_TTS_VOICE || "alloy",
      input: text,
      instructions: "Read in clear spoken Palestinian Arabic with a natural, friendly pace.",
      response_format: "mp3",
    });

    const audio = Buffer.from(await speech.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    return res.send(audio);
  } catch (error) {
    console.error("OpenAI story audio failed.", error);
    return res.status(502).json({ error: "OpenAI story audio failed." });
  }
});

app.listen(port, () => {
  console.log(`Arabic vocabulary API listening on http://localhost:${port}`);
});
