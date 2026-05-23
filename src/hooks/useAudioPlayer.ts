import { useRef, useState } from "react";
import { fetchStoryAudio } from "../api/storiesApi";
import { revokeObjectUrl } from "../utils/story";

export function useAudioPlayer(onError: (message: string) => void) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function playBlob(blob: Blob) {
    const nextUrl = URL.createObjectURL(blob);
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    revokeObjectUrl(audio.src);
    audio.src = nextUrl;
    audio.onended = () => {
      setIsSpeaking(false);
      revokeObjectUrl(nextUrl);
    };
    audio.onerror = () => {
      setIsSpeaking(false);
      onError("The audio could not be played.");
      revokeObjectUrl(nextUrl);
    };
    setIsSpeaking(true);
    await audio.play();
  }

  async function speak(text: string) {
    setIsAudioLoading(true);

    try {
      const blob = await fetchStoryAudio(text);
      await playBlob(blob);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Audio generation failed.");
    } finally {
      setIsAudioLoading(false);
    }
  }

  function stopSpeaking() {
    audioRef.current?.pause();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
  }

  return { isSpeaking, isAudioLoading, speak, playBlob, stopSpeaking };
}
