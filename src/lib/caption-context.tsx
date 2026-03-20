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

export interface VideoSegment {
  id: string;
  start: number;
  end: number;
  selected: boolean;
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
  videoSegments: VideoSegment[];
  setVideoSegments: (segments: VideoSegment[]) => void;
  addVideoSegment: (start: number, end: number) => void;
  updateVideoSegment: (id: string, updates: Partial<VideoSegment>) => void;
  removeVideoSegment: (id: string) => void;
  selectVideoSegment: (id: string | null) => void;
  deleteSelectedSegments: () => void;
}

const CaptionContext = createContext<CaptionContextType | undefined>(undefined);

export function CaptionProvider({ children }: { children: ReactNode }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState<number | null>(null);
  const [videoSegments, setVideoSegments] = useState<VideoSegment[]>([]);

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

  const addVideoSegment = (start: number, end: number) => {
    const id = Math.random().toString(36).substr(2, 9);
    setVideoSegments((prev) => [...prev, { id, start, end, selected: false }].sort((a, b) => a.start - b.start));
  };

  const updateVideoSegment = (id: string, updates: Partial<VideoSegment>) => {
    setVideoSegments((prev) =>
      prev.map((seg) => (seg.id === id ? { ...seg, ...updates } : seg)).sort((a, b) => a.start - b.start)
    );
  };

  const removeVideoSegment = (id: string) => {
    setVideoSegments((prev) => prev.filter((seg) => seg.id !== id));
  };

  const selectVideoSegment = (id: string | null) => {
    setVideoSegments((prev) =>
      prev.map((seg) => ({ ...seg, selected: id ? seg.id === id : false }))
    );
  };

  const deleteSelectedSegments = () => {
    setVideoSegments((prev) => {
      const remaining = prev.filter((seg) => !seg.selected);

      // Delete captions that fall outside the remaining video segments
      if (remaining.length > 0) {
        const minTime = Math.min(...remaining.map(s => s.start));
        const maxTime = Math.max(...remaining.map(s => s.end));

        setCaptions((currentCaptions) =>
          currentCaptions.filter((cap) => {
            // Keep caption if it overlaps with any remaining segment
            return remaining.some((seg) =>
              !(cap.end <= seg.start || cap.start >= seg.end)
            );
          })
        );
      } else {
        // If all segments deleted, clear all captions
        setCaptions([]);
      }

      return remaining;
    });
  };

  return (
    <CaptionContext.Provider
      value={{
        currentStep, setCurrentStep,
        captions, setCaptions,
        addCaption, updateCaption, removeCaption,
        videoFile, setVideoFile, videoUrl,
        trimStart, setTrimStart, trimEnd, setTrimEnd,
        videoSegments, setVideoSegments,
        addVideoSegment, updateVideoSegment, removeVideoSegment,
        selectVideoSegment, deleteSelectedSegments,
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
