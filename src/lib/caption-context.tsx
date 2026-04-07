import { createContext, useContext, useState, useRef, useCallback, ReactNode } from "react";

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
  capitalize: boolean;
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
  undo: () => void;
  canUndo: boolean;
}

const CaptionContext = createContext<CaptionContextType | undefined>(undefined);

const MAX_UNDO = 50;

export function CaptionProvider({ children }: { children: ReactNode }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [captions, setCaptionsRaw] = useState<CaptionSegment[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState<number | null>(null);
  const [videoSegments, setVideoSegments] = useState<VideoSegment[]>([]);
  const undoStack = useRef<CaptionSegment[][]>([]);

  const videoUrl = videoFile ? URL.createObjectURL(videoFile) : null;

  const pushUndo = useCallback((prev: CaptionSegment[]) => {
    undoStack.current = [...undoStack.current.slice(-(MAX_UNDO - 1)), prev.map(c => ({ ...c }))];
  }, []);

  const setCaptions = useCallback((caps: CaptionSegment[]) => {
    setCaptionsRaw(prev => { pushUndo(prev); return caps; });
  }, [pushUndo]);

  const undo = useCallback(() => {
    if (undoStack.current.length === 0) return;
    const prev = undoStack.current.pop()!;
    setCaptionsRaw(prev);
  }, []);

  const canUndo = undoStack.current.length > 0;

  const addCaption = useCallback((caption: Omit<CaptionSegment, "id">) => {
    const id = Math.random().toString(36).substr(2, 9);
    setCaptionsRaw((prev) => { pushUndo(prev); return [...prev, { ...caption, id }]; });
  }, [pushUndo]);

  const updateCaption = useCallback((id: string, updates: Partial<CaptionSegment>) => {
    setCaptionsRaw((prev) => { pushUndo(prev); return prev.map((cap) => (cap.id === id ? { ...cap, ...updates } : cap)); });
  }, [pushUndo]);

  const removeCaption = useCallback((id: string) => {
    setCaptionsRaw((prev) => { pushUndo(prev); return prev.filter((cap) => cap.id !== id); });
  }, [pushUndo]);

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
    setVideoSegments((prev) => prev.filter((seg) => !seg.selected));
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
        undo, canUndo,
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
