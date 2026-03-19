import { createContext, useContext, useState, ReactNode } from "react";

export type StylePreset =
  | "karaoke"
  | "bold-pop"
  | "energetic-flicker"
  | "clean-modern"
  | "typewriter"
  | "slide-in"
  | "zoom-pulse"
  | "shake"
  | "bounce-drop"
  | "glitch"
  | "wave"
  | "neon-glow"
  | "spin-in"
  | "elastic"
  | "fade-scale"
  | "stomp";

export type FontChoice =
  | "russo-one"
  | "bebas-neue"
  | "anton"
  | "bangers"
  | "oswald"
  | "permanent-marker"
  | "inter"
  | "righteous"
  | "bungee"
  | "passion-one"
  | "black-ops-one"
  | "alfa-slab"
  | "monoton";

export interface CaptionSegment {
  id: string;
  text: string;
  start: number;
  end: number;
  style: StylePreset;
  fontFamily: FontChoice;
  color: string;
  highlightColor: string;
  fontSize: number;
  outline: boolean;
  posX: number;
  posY: number;
  wordDuration: number | null;
  groupId: string | null;
}

interface CaptionContextType {
  currentStep: number;
  setCurrentStep: (step: number) => void;
  captions: CaptionSegment[];
  setCaptions: (captions: CaptionSegment[]) => void;
  addCaption: (caption: Omit<CaptionSegment, "id">) => void;
  updateCaption: (id: string, updates: Partial<CaptionSegment>) => void;
  removeCaption: (id: string) => void;
  videoFile: File | null;
  setVideoFile: (file: File | null) => void;
  videoUrl: string | null;
  trimStart: number;
  setTrimStart: (t: number) => void;
  trimEnd: number | null;
  setTrimEnd: (t: number | null) => void;
}

const CaptionContext = createContext<CaptionContextType | undefined>(undefined);

export function CaptionProvider({ children }: { children: ReactNode }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState<number | null>(null);

  const videoUrl = videoFile ? URL.createObjectURL(videoFile) : null;

  const addCaption = (caption: Omit<CaptionSegment, "id">) => {
    const id = Math.random().toString(36).substr(2, 9);
    setCaptions((prev) => [...prev, { ...caption, id }]);
  };

  const updateCaption = (id: string, updates: Partial<CaptionSegment>) => {
    setCaptions((prev) =>
      prev.map((cap) => (cap.id === id ? { ...cap, ...updates } : cap))
    );
  };

  const removeCaption = (id: string) => {
    setCaptions((prev) => prev.filter((cap) => cap.id !== id));
  };

  return (
    <CaptionContext.Provider
      value={{
        currentStep, setCurrentStep,
        captions, setCaptions,
        addCaption, updateCaption, removeCaption,
        videoFile, setVideoFile, videoUrl,
        trimStart, setTrimStart, trimEnd, setTrimEnd,
      }}
    >
      {children}
    </CaptionContext.Provider>
  );
}

export function useCaptionStore() {
  const context = useContext(CaptionContext);
  if (!context) throw new Error("useCaptionStore must be used within a CaptionProvider");
  return context;
}
