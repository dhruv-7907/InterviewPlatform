import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for browser-native SpeechSynthesis (Web Speech API).
 * Free, client-side, zero latency text-to-speech.
 * Automatically chooses the best natural sounding English voice available.
 */
export const useSpeechSynthesis = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSupported, setIsSupported] = useState(false);

  const synthRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSupported(true);
      synthRef.current = window.speechSynthesis;

      const updateVoices = () => {
        const availableVoices = synthRef.current.getVoices();
        setVoices(availableVoices);

        // Pick preferred English voice (Natural / Google / Microsoft / Samantha)
        const englishVoices = availableVoices.filter((v) => v.lang.startsWith('en'));
        const preferred =
          englishVoices.find((v) => v.name.includes('Natural') || v.name.includes('Online')) ||
          englishVoices.find((v) => v.name.includes('Google') || v.name.includes('Zira') || v.name.includes('David')) ||
          englishVoices[0] ||
          availableVoices[0];

        setSelectedVoice(preferred || null);
      };

      updateVoices();

      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = updateVoices;
      }
    } else {
      setIsSupported(false);
    }

    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (text, options = {}) => {
      if (!synthRef.current || !text) return;

      // Cancel any ongoing speech before starting new one
      synthRef.current.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      if (options.voice || selectedVoice) {
        utterance.voice = options.voice || selectedVoice;
      }
      utterance.rate = options.rate || 1.0;   // 0.9 to 1.1 feels most natural
      utterance.pitch = options.pitch || 1.0;
      utterance.volume = options.volume || 1.0;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
        if (options.onStart) options.onStart();
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        if (options.onEnd) options.onEnd();
      };

      utterance.onerror = (e) => {
        console.warn('Speech synthesis utterance error:', e);
        setIsSpeaking(false);
        setIsPaused(false);
        if (options.onError) options.onError(e);
      };

      synthRef.current.speak(utterance);
    },
    [selectedVoice]
  );

  const stop = useCallback(() => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const pause = useCallback(() => {
    if (!synthRef.current) return;
    synthRef.current.pause();
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    if (!synthRef.current) return;
    synthRef.current.resume();
    setIsPaused(false);
  }, []);

  return {
    isSpeaking,
    isPaused,
    voices,
    selectedVoice,
    setSelectedVoice,
    isSupported,
    speak,
    stop,
    pause,
    resume,
  };
};
