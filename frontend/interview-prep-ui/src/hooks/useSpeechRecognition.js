import { useState, useEffect, useRef, useCallback } from 'react';
import {
  extractContextKeywords,
  selectBestSpeechAlternative,
  correctTechnicalSpeechTerms,
  mergeTranscriptSegments,
} from '../utils/speechPostProcessor';

const PREFERRED_AUDIO_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

function getSupportedAudioMimeType() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  if (typeof MediaRecorder.isTypeSupported !== 'function') return 'audio/webm';
  return PREFERRED_AUDIO_MIMES.find((mime) => MediaRecorder.isTypeSupported(mime)) || '';
}

/**
 * Custom hook for browser-native SpeechRecognition (Web Speech API)
 * enhanced with:
 * - Indian English ('en-IN') default & selectable accents
 * - maxAlternatives=5 scoring against active interview question & tech terms
 * - Context-aware technical term post-processing
 * - Optional MediaRecorder audio capture for Gemini AI high-accuracy transcription
 */
export const useSpeechRecognition = (options = {}) => {
  const {
    lang = 'en-IN',
    continuous = true,
    interimResults = true,
    maxAlternatives = 5,
    questionText = '',
    category = '',
    enableAudioCapture = true,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const [hasRecordedAudio, setHasRecordedAudio] = useState(false);

  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const restartTimerRef = useRef(null);

  const questionTextRef = useRef(questionText);
  const categoryRef = useRef(category);
  const enableAudioCaptureRef = useRef(enableAudioCapture);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordedAudioRef = useRef({ blob: null, mimeType: '', segmentPrefix: '' });
  const stopAudioResolverRef = useRef(null);
  const transcriptRef = useRef('');
  const segmentPrefixRef = useRef('');

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    questionTextRef.current = questionText;
  }, [questionText]);

  useEffect(() => {
    categoryRef.current = category;
  }, [category]);

  useEffect(() => {
    enableAudioCaptureRef.current = enableAudioCapture;
  }, [enableAudioCapture]);

  const releaseMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopMediaRecorder = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        releaseMediaStream();
        resolve(recordedAudioRef.current);
        return;
      }

      const timeout = setTimeout(() => {
        releaseMediaStream();
        resolve(recordedAudioRef.current);
      }, 600);

      stopAudioResolverRef.current = (result) => {
        clearTimeout(timeout);
        resolve(result);
      };

      try {
        recorder.stop();
      } catch {
        clearTimeout(timeout);
        releaseMediaStream();
        resolve(recordedAudioRef.current);
      }
    });
  }, [releaseMediaStream]);

  const startMediaRecorder = useCallback(async () => {
    if (
      !enableAudioCaptureRef.current ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      return;
    }

    // If already recording, keep current recorder running
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      return;
    }

    // Start a fresh WebM container for this mic burst (avoids concatenating multiple headers)
    audioChunksRef.current = [];
    recordedAudioRef.current = { blob: null, mimeType: '', segmentPrefix: segmentPrefixRef.current };
    setHasRecordedAudio(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // User might have stopped mic while awaiting permission
      if (!shouldListenRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      mediaStreamRef.current = stream;
      const mimeType = getSupportedAudioMimeType();
      let recorder;
      try {
        recorder = new MediaRecorder(
          stream,
          mimeType ? { mimeType, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }
        );
      } catch {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      }

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        if (audioChunksRef.current.length > 0) {
          const blob = new Blob(audioChunksRef.current, { type: finalMime });
          recordedAudioRef.current = {
            blob,
            mimeType: finalMime,
            segmentPrefix: segmentPrefixRef.current,
          };
          setHasRecordedAudio(blob.size > 0);
        }
        releaseMediaStream();
        mediaRecorderRef.current = null;

        if (stopAudioResolverRef.current) {
          const resolver = stopAudioResolverRef.current;
          stopAudioResolverRef.current = null;
          resolver(recordedAudioRef.current);
        }
      };

      recorder.start(500);
      mediaRecorderRef.current = recorder;
    } catch (err) {
      // Never block Web Speech API if MediaRecorder fails (e.g. driver mic lock)
      console.warn('Optional audio capture unavailable, using Web Speech API only:', err);
    }
  }, [releaseMediaStream]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      setError('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    setIsSupported(true);
    const recognition = new SpeechRecognition();
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = lang;
    recognition.maxAlternatives = maxAlternatives;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event) => {
      const qText = questionTextRef.current;
      const cat = categoryRef.current;
      const contextKeywords = extractContextKeywords(qText, cat);

      let currentFinal = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const rawChosen = selectBestSpeechAlternative(result, contextKeywords);
        const cleaned = correctTechnicalSpeechTerms(rawChosen, qText, cat);

        if (result.isFinal) {
          if (cleaned) {
            currentFinal = currentFinal ? `${currentFinal} ${cleaned}` : cleaned;
          }
        } else if (cleaned) {
          currentInterim = currentInterim ? `${currentInterim} ${cleaned}` : cleaned;
        }
      }

      if (currentFinal) {
        setTranscript((prev) => mergeTranscriptSegments(prev, currentFinal));
      }
      setInterimTranscript(currentInterim);
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      console.warn('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone access denied. Please allow microphone permissions in your browser.');
        setIsListening(false);
        shouldListenRef.current = false;
        stopMediaRecorder();
      } else if (event.error === 'network') {
        setError('Speech service network issue. Check your internet connection or type/edit below.');
      } else {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (shouldListenRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = setTimeout(() => {
          if (!shouldListenRef.current || !recognitionRef.current) return;
          try {
            recognitionRef.current.start();
          } catch {
            setIsListening(false);
          }
        }, 120);
      } else {
        setIsListening(false);
        setInterimTranscript('');
      }
    };

    recognitionRef.current = recognition;

    return () => {
      clearTimeout(restartTimerRef.current);
      shouldListenRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      stopMediaRecorder();
    };
  }, [lang, continuous, interimResults, maxAlternatives, stopMediaRecorder]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;
    clearTimeout(restartTimerRef.current);
    try {
      segmentPrefixRef.current = transcriptRef.current.trim();
      shouldListenRef.current = true;
      recognitionRef.current.start();
      setError(null);
      startMediaRecorder();
    } catch (e) {
      console.warn('Recognition start exception:', e);
    }
  }, [startMediaRecorder]);

  const stopListening = useCallback(async () => {
    clearTimeout(restartTimerRef.current);
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('Recognition stop exception:', e);
      }
    }
    setIsListening(false);
    setInterimTranscript('');
    return await stopMediaRecorder();
  }, [stopMediaRecorder]);

  const clearRecordedAudio = useCallback(() => {
    audioChunksRef.current = [];
    recordedAudioRef.current = { blob: null, mimeType: '', segmentPrefix: '' };
    setHasRecordedAudio(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    clearRecordedAudio();
  }, [clearRecordedAudio]);

  const getRecordedAudio = useCallback(() => recordedAudioRef.current, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    hasRecordedAudio,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
    clearRecordedAudio,
    getRecordedAudio,
  };
};
