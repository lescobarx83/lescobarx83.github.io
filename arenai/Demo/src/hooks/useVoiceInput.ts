import { useState, useRef, useEffect, useCallback } from "react";

export type VoiceInputState =
  | "idle"
  | "listening"
  | "processing"
  | "unsupported"
  | "permission-denied"
  | "error";

interface UseVoiceInputOptions {
  language?: string;
  onFinalTranscript: (text: string) => void;
  onErrorMessage?: (key: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onresult: ((event: any) => void) | null;
}

function getSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  return (
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition ||
    null
  );
}

function mapRecognitionLang(lang?: string): string {
  const low = (lang || "en").toLowerCase();
  if (low.startsWith("es")) return "es-CR";
  if (low.startsWith("zh")) return "zh-CN";
  return "en-US";
}

export function useVoiceInput({
  language = "en",
  onFinalTranscript,
  onErrorMessage,
}: UseVoiceInputOptions) {
  const [voiceState, setVoiceState] = useState<VoiceInputState>("idle");
  const [interimTranscript, setInterimTranscript] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isSupported = Boolean(getSpeechCtor());

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setVoiceState((prev) => (prev === "listening" ? "processing" : prev));
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setVoiceState("unsupported");
      onErrorMessage?.("chat.voice.unsupported");
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    try {
      const rec = new Ctor();
      rec.lang = mapRecognitionLang(language);
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setInterimTranscript("");
        setVoiceState("listening");
      };

      rec.onresult = (event: any) => {
        let interim = "";
        let finalStr = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) finalStr += chunk;
          else interim += chunk;
        }
        setInterimTranscript(interim);
        if (finalStr.trim()) {
          onFinalTranscript(finalStr.trim());
          setInterimTranscript("");
        }
      };

      rec.onspeechend = () => {
        setVoiceState("processing");
      };

      rec.onerror = (event: { error?: string }) => {
        const err = event?.error || "";
        if (err === "aborted") {
          setVoiceState("idle");
          return;
        }
        if (err === "not-allowed" || err === "service-not-allowed") {
          setVoiceState("permission-denied");
          onErrorMessage?.("chat.voice.permissionDenied");
          return;
        }
        if (err === "no-speech") {
          setVoiceState("idle");
          onErrorMessage?.("chat.voice.noSpeech");
          return;
        }
        setVoiceState("error");
        onErrorMessage?.("chat.voice.error");
      };

      rec.onend = () => {
        setInterimTranscript("");
        setVoiceState((prev) =>
          prev === "permission-denied" || prev === "unsupported" ? prev : "idle"
        );
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setVoiceState("error");
      onErrorMessage?.("chat.voice.error");
    }
  }, [language, onFinalTranscript, onErrorMessage]);

  const toggleListening = useCallback(() => {
    if (voiceState === "listening") {
      stopListening();
    } else {
      startListening();
    }
  }, [voiceState, startListening, stopListening]);

  return {
    isSupported,
    voiceState,
    isListening: voiceState === "listening",
    interimTranscript,
    recognitionLang: mapRecognitionLang(language),
    startListening,
    stopListening,
    toggleListening,
  };
}
