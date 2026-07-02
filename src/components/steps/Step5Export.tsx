import { useState } from "react";
import { useCaptionStore } from "@/lib/caption-context";
import { exportVideoWithCaptions } from "@/lib/ffmpeg-utils";
import { Download, Loader2, Sparkles, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

export function Step5Export() {
  const { currentMediaFile, captions, setCurrentStep, trimStart, trimEnd, videoSegments } = useCaptionStore();
  const [resolution, setResolution] = useState<'720p' | '1080p'>('1080p');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const handleExport = async () => {
    if (!currentMediaFile || currentMediaFile.type !== 'video') return;
    setIsExporting(true);
    setProgress(0);

    try {
      const result = await exportVideoWithCaptions(currentMediaFile.file, captions, resolution, (p) => {
        setProgress(p);
      }, trimStart, trimEnd, videoSegments);
      setResultUrl(result.url);
    } catch (error) {
      console.error("Export failed", error);
      alert("Export failed. Please check console.");
    } finally {
      setIsExporting(false);
    }
  };

  const downloadFile = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `Fire_Captions_${resolution}.mp4`;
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
            Burn your captions permanently into the video. Choose your resolution and export.
          </p>

          {!resultUrl && !isExporting && (
            <div className="space-y-6">
              <div className="flex gap-2 rounded-xl bg-secondary p-1.5">
                <button
                  onClick={() => setResolution('720p')}
                  className={`flex-1 rounded-lg py-3 font-bold transition-all ${
                    resolution === '720p'
                      ? 'bg-background text-primary shadow'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  720p Fast
                </button>
                <button
                  onClick={() => setResolution('1080p')}
                  className={`flex-1 rounded-lg py-3 font-bold transition-all ${
                    resolution === '1080p'
                      ? 'bg-background text-primary shadow'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  1080p HD
                </button>
              </div>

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
                Forging Video...{progress}%
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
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
              if (resultUrl) setResultUrl(null);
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
