import { useState } from "react";
import { recognize } from "tesseract.js";
import { DraftPair } from "../types";
import { imageToCanvas } from "../utils/image";
import { parsePairs } from "../utils/vocabulary";

export function useOcr() {
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrStatus, setOcrStatus] = useState("");

  async function extractPairs(file: File): Promise<DraftPair[]> {
    setIsExtracting(true);
    setOcrStatus("Extracting words from the picture...");

    try {
      const canvas = await imageToCanvas(file, 0);
      const result = await recognize(canvas, "heb", {
        logger: (message) => {
          if (message.status === "recognizing text") {
            setOcrStatus(`Extracting words... ${Math.round(message.progress * 100)}%`);
          }
        },
      });

      return parsePairs(result.data.text).filter((pair) => pair.arabic && pair.hebrew);
    } finally {
      setIsExtracting(false);
    }
  }

  return { isExtracting, ocrStatus, setOcrStatus, extractPairs };
}
