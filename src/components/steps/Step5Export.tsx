import { useState, useEffect } from "react";
import { useCaptionStore } from "@/lib/caption-context";
import { exportVideoWithCaptions } from "@/lib/ffmpeg-utils";
import { Download, Loader2, Sparkles, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

export function Step5Export() {
  const { currentMediaFile, captions, setCurrentStep, trimStart, trimEnd, videoSegments } = useCaptionStore();
  const [resolution, setResolution] = useState<'720p' | '1080p' | '4k'>('1080p');
  const [videoResolution, setVideoResolution] = useState<'720p' | '1080p' | '4k' | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultMimeType, setResultMimeType] = useState<string | null>(null);

  useEffect(() => () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
  }, [resultUrl]);

  // Detect video resolution on mount/change
  useEffect(() => {
    if (!currentMediaFile || currentMediaFile.type !== 'video') {
      setVideoResolution(null);
      return;
    }

    const video = document.createElement('video');
    video.src = URL.createObjectURL(currentMediaFile.file);
    video.muted = true;

    const detectResolution = () => {
      const height = video.videoHeight;
      // Detect resolution based on height
      let detected: '720p' | '1080p' | '4k';
      if (height >= 2160) {
        detected = '4k';
      } else if (height >= 1080) {
        detected = '1080p';
      } else {
        detected = '720p';
      }
      setVideoResolution(detected);
      setResolution(detected);
    };

    video.onloadedmetadata = detectResolution;
    video.onerror = () => {
      setVideoResolution('4k');
      setResolution('4k');
    };
  }, [currentMediaFile]);

  const handleExport = async () => {
    if (!currentMediaFile || currentMediaFile.type !== 'video') return;
    setIsExporting(true);
    setProgress(0);

    try {
      const result = await exportVideoWithCaptions(
        currentMediaFile.file,
        captions,
        resolution,
        (p) => {
          console.log('Export progress:', p);
          setProgress(p);
        },
        trimStart,
        trimEnd,
        videoSegments
      );
      console.log('Export complete:', result);
      setResultUrl(result.url);
      setResultMimeType(result.mimeType);
      setProgress(100);
    } catch (error) {
      console.error("Export failed", error);
      alert("Export failed: " + (error instanceof Error ? error.message : String(error)));
      setProgress(0);
    } finally {
      setIsExporting(false);
    }
  };

  const downloadFile = async () => {
    if (!resultUrl) return;
    const extension = resultMimeType === 'video/webm' ? 'webm' : 'mp4';
    const filename = `Fire_Captions_${resolution}.${extension}`;

    try {
      const blob = await fetch(resultUrl).then((response) => response.blob());
      const file = new File([blob], filename, { type: resultMimeType || blob.type });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }

    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = filename;
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-lg px-4"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 text-center">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

        <div className="relative">
          <h2 className="mb-2 font-display text-3xl tracking-wide text-foreground">Ready to Forge</h2>
          <p className="mb-8 text-sm text-muted-foreground">
            Burn your captions permanently into the video. Exporting at {videoResolution || 'original'} quality.
          </p>

          {!resultUrl && !isExporting && (
            <div className="space-y-6">
              {videoResolution && (
                <div className="rounded-lg bg-primary/10 border border-primary/20 p-3">
                  <p className="text-xs font-semibold text-primary">
                    📹 Video Resolution Detected: {videoResolution}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Export quality will match your uploaded video
                  </p>
                </div>
              )}

              <button
                onClick={handleExport}
                disabled={!currentMediaFile || currentMediaFile.type !== 'video'}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0"
              >
                <Sparkles className="h-5 w-5" />
                BURN CAPTIONS NOW
              </button>
            </div>
          )}

          {isExporting && (
            <div className="space-y-4">
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
              <p className="font-display text-lg tracking-wide">
                Forging Video...
              </p>
              <p className="text-sm text-muted-foreground">
                {progress < 85 ? 'Rendering frames...' : 'Finalizing metadata...'}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">{progress}%</p>
            </div>
          )}

          {resultUrl && !isExporting && (
            <div className="space-y-4">
              <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
              <h3 className="font-display text-xl tracking-wide">Video Successfully Forged!</h3>
              <button
                onClick={downloadFile}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
              >
                <Download className="h-5 w-5" />
                DOWNLOAD VIDEO
              </button>
            </div>
          )}
        </div>
      </div>

      {!isExporting && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={() => {
              if (resultUrl) {
                URL.revokeObjectURL(resultUrl);
                setResultUrl(null);
                setResultMimeType(null);
              }
              else setCurrentStep(2);
            }}
            className="rounded-xl px-6 py-3 font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Back
          </button>
        </div>
      )}
    </motion.div>
  );
}
