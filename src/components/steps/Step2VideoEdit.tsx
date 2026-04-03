import { useState, useRef, useEffect, useCallback } from "react";
import { useCaptionStore } from "@/lib/caption-context";
import { Play, Pause, SkipBack, Scissors, ArrowLeftToLine, ArrowRightToLine, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { formatTime } from "@/lib/format-time";
import { motion } from "framer-motion";
import { VideoSegmentTimeline } from "./VideoSegmentTimeline";

const FRAME_W = 270;
const FRAME_H = 480;

export function Step2VideoEdit() {
  const {
    videoUrl,
    setCurrentStep,
    trimStart,
    setTrimStart,
    trimEnd,
    setTrimEnd,
    videoSegments,
    addVideoSegment,
    setVideoSegments,
  } = useCaptionStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime);
    const onPlay = () => { setIsPlaying(true); setIsPaused(false); };
    const onPause = () => { setIsPlaying(false); setIsPaused(true); };
    const onLoaded = () => setDuration(v.duration);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onLoaded);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onLoaded);
    };
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    isPlaying ? v.pause() : v.play();
  };

  const restart = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play();
  };

  const handleSplitVideo = () => {
    if (!isPaused || duration === 0) return;
    const splitTime = currentTime;

    if (videoSegments.length === 0) {
      addVideoSegment(0, splitTime);
      addVideoSegment(splitTime, duration);
    } else {
      const segmentToSplit = videoSegments.find(
        seg => splitTime > seg.start && splitTime < seg.end
      );
      if (segmentToSplit) {
        const newSegments = videoSegments.filter(seg => seg.id !== segmentToSplit.id);
        newSegments.push({
          id: Math.random().toString(36).substr(2, 9),
          start: segmentToSplit.start,
          end: splitTime,
          selected: false
        });
        newSegments.push({
          id: Math.random().toString(36).substr(2, 9),
          start: splitTime,
          end: segmentToSplit.end,
          selected: true
        });
        setVideoSegments(newSegments.sort((a, b) => a.start - b.start));
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4"
    >
      <h2 className="font-display text-2xl tracking-wide text-foreground">Edit Your Video</h2>
      <p className="text-sm text-muted-foreground">Trim, split, and adjust your video before adding captions.</p>

      {/* Phone frame */}
      <div
        className="relative overflow-hidden rounded-3xl border-2 border-border bg-black"
        style={{ width: FRAME_W, height: FRAME_H }}
      >
        {videoUrl ? (
          <video ref={videoRef} src={videoUrl} className="h-full w-full object-cover" playsInline muted={isMuted} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No video uploaded.
          </div>
        )}
      </div>

      {/* Playback controls */}
      <div className="flex w-full max-w-[270px] items-center gap-2">
        <button onClick={restart} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70">
          <SkipBack className="h-4 w-4" />
        </button>
        <button onClick={togglePlay} className="rounded-lg bg-primary p-2 transition hover:bg-primary/90">
          {isPlaying ? <Pause className="h-4 w-4 text-primary-foreground" /> : <Play className="h-4 w-4 text-primary-foreground" />}
        </button>
        <button onClick={() => setIsMuted(!isMuted)} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70">
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <div className="relative flex-1">
          {duration > 0 && (
            <div className="absolute inset-0 flex items-center pointer-events-none">
              <div className="relative h-1.5 w-full rounded-full">
                {trimStart > 0 && (
                  <div
                    className="absolute top-0 left-0 h-full rounded-l-full bg-destructive/30"
                    style={{ width: `${(trimStart / duration) * 100}%` }}
                  />
                )}
                {trimEnd !== null && trimEnd < duration && (
                  <div
                    className="absolute top-0 right-0 h-full rounded-r-full bg-destructive/30"
                    style={{ width: `${((duration - trimEnd) / duration) * 100}%` }}
                  />
                )}
              </div>
            </div>
          )}
          <input
            type="range" min="0" max={duration || 1} step="0.01" value={currentTime}
            onChange={(e) => {
              const t = parseFloat(e.target.value);
              setCurrentTime(t);
              if (videoRef.current) videoRef.current.currentTime = t;
            }}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
          />
        </div>
      </div>
      <div className="flex w-full max-w-[270px] justify-between text-xs text-muted-foreground">
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>

      {/* Video Editing Toolbar */}
      <div className="w-full max-w-[270px] rounded-xl border border-border bg-card p-2">
        <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Video Edit</p>
        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={() => {
              setTrimStart(currentTime);
              if (trimEnd !== null && currentTime >= trimEnd) setTrimEnd(null);
            }}
            className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
            title="Set trim start at playhead"
          >
            <ArrowLeftToLine className="h-3.5 w-3.5" />
            In
          </button>
          <button
            onClick={() => {
              setTrimEnd(currentTime);
              if (currentTime <= trimStart) setTrimStart(0);
            }}
            className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
            title="Set trim end at playhead"
          >
            <ArrowRightToLine className="h-3.5 w-3.5" />
            Out
          </button>
          <button
            onClick={handleSplitVideo}
            disabled={!isPaused}
            className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground disabled:opacity-30"
            title="Split video at playhead"
          >
            <Scissors className="h-3.5 w-3.5" />
            Split
          </button>
          <button
            onClick={() => {
              setTrimStart(0);
              setTrimEnd(null);
            }}
            className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
            title="Reset trim points"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
        {(trimStart > 0 || trimEnd !== null) && (
          <div className="mt-2 flex items-center justify-between rounded-lg bg-primary/10 px-2 py-1 text-[10px] text-primary">
            <span>Trim: {formatTime(trimStart)} – {formatTime(trimEnd ?? duration)}</span>
            <span>{formatTime((trimEnd ?? duration) - trimStart)} total</span>
          </div>
        )}
      </div>

      {/* Video Segment Timeline */}
      <VideoSegmentTimeline
        duration={duration}
        currentTime={currentTime}
        isPaused={isPaused}
        onSplitVideo={handleSplitVideo}
      />

      {/* Navigation */}
      <div className="flex w-full max-w-[270px] justify-between pt-2">
        <button
          onClick={() => setCurrentStep(1)}
          className="rounded-xl bg-secondary px-5 py-3 font-display text-sm uppercase tracking-wider text-foreground transition-all hover:bg-secondary/70"
        >
          ← Back
        </button>
        <button
          onClick={() => setCurrentStep(3)}
          className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
        >
          Next: Captions →
        </button>
      </div>
    </motion.div>
  );
}
