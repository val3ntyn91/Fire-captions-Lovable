import { useRef, useState, useEffect } from "react";
import { useCaptionStore } from "@/lib/caption-context";
import { VideoSegmentTimeline } from "./VideoSegmentTimeline";
import { formatTime } from "@/lib/format-time";
import { Play, Pause, SkipBack } from "lucide-react";
import { motion } from "framer-motion";

export function Step3VideoEditor() {
  const {
    videoFile,
    videoUrl,
    videoSegments,
    addVideoSegment,
    setCurrentStep
  } = useCaptionStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleRestart = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play();
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSplitVideo = () => {
    if (videoSegments.length === 0) {
      // First split: create two segments
      addVideoSegment(0, currentTime);
      addVideoSegment(currentTime, duration);
    } else {
      // Find and split the segment containing currentTime
      const segmentToSplit = videoSegments.find(
        s => s.start < currentTime && s.end > currentTime
      );

      if (segmentToSplit) {
        addVideoSegment(currentTime, segmentToSplit.end);
      }
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);

    return () => {
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
    };
  }, []);

  if (!videoFile || !videoUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 text-center"
      >
        <p className="mb-4 text-lg text-muted-foreground">
          Please upload a video first.
        </p>
        <button
          onClick={() => setCurrentStep(2)}
          className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Go to Upload
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-6xl"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Video Player */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            {/* Video Display */}
            <div className="mb-4 aspect-video overflow-hidden rounded-xl bg-black">
              <video
                ref={videoRef}
                src={videoUrl}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Playback Controls */}
            <div className="space-y-4">
              {/* Timeline Scrubber */}
              <div className="space-y-2">
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={(e) => {
                    const time = parseFloat(e.target.value);
                    setCurrentTime(time);
                    if (videoRef.current) {
                      videoRef.current.currentTime = time;
                    }
                  }}
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Control Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-2 font-bold text-foreground transition-all hover:bg-secondary/70"
                  title="Restart video"
                >
                  <SkipBack className="h-4 w-4" />
                  Restart
                </button>
                <button
                  onClick={handlePlayPause}
                  className="flex items-center justify-center gap-2 flex-1 rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground transition-all hover:bg-primary/90"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-5 w-5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5" />
                      Play
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4">
            <h3 className="font-bold text-foreground mb-2">How to Edit Video:</h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>✂️ <strong>Pause</strong> the video at a point you want to split</li>
              <li>✂️ Click <strong>"Split Video"</strong> to create segments</li>
              <li>👆 <strong>Select segments</strong> by clicking on them in the timeline</li>
              <li>🗑️ Click <strong>"Delete"</strong> to remove unwanted segments</li>
              <li>🎯 <strong>Drag segment edges</strong> to fine-tune timing</li>
              <li>➡️ Captions will be automatically synced to remaining segments in next step</li>
            </ul>
          </div>
        </div>

        {/* Video Segments Editor Sidebar */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-bold text-foreground mb-4">Video Segments</h3>
          <VideoSegmentTimeline
            duration={duration}
            currentTime={currentTime}
            isPaused={!isPlaying}
            onSplitVideo={handleSplitVideo}
          />
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="mt-8 flex items-center justify-between pt-6 border-t border-border">
        <button
          onClick={() => setCurrentStep(2)}
          className="rounded-xl px-6 py-3 font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
        >
          Back
        </button>
        <button
          onClick={() => setCurrentStep(4)}
          className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
        >
          Next: Preview
        </button>
      </div>
    </motion.div>
  );
}
