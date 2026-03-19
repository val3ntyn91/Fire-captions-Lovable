import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useCaptionStore } from "@/lib/caption-context";
import { UploadCloud, Film, X } from "lucide-react";
import { motion } from "framer-motion";

export function Step2Upload() {
  const { videoFile, setVideoFile, videoUrl, setCurrentStep } = useCaptionStore();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setVideoFile(acceptedFiles[0]);
    }
  }, [setVideoFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4'],
      'video/quicktime': ['.mov'],
      'video/webm': ['.webm']
    },
    maxFiles: 1
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-2xl px-4"
    >
      {!videoFile ? (
        <div
          {...getRootProps()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center transition-all ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-card hover:border-primary/50"
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mb-4 h-16 w-16 text-muted-foreground" />
          <h2 className="mb-2 font-display text-2xl tracking-wide text-foreground">
            {isDragActive ? "Drop it like it's hot" : "Drag & Drop Video Here"}
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">MP4, MOV, or WebM up to 500MB</p>
          <span className="rounded-xl bg-secondary px-6 py-3 font-bold text-foreground transition-colors hover:bg-secondary/70">
            Browse Files
          </span>
        </div>
      ) : (
        <div className="space-y-6 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Film className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-display text-sm tracking-wide text-foreground">{videoFile.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {(videoFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={() => setVideoFile(null)}
              className="rounded-full p-3 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {videoUrl && (
            <video
              src={videoUrl}
              controls
              className="w-full rounded-xl"
            />
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentStep(1)}
              className="rounded-xl px-6 py-3 font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
            >
              Back
            </button>
            <button
              onClick={() => setCurrentStep(3)}
              className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
            >
              Next: Video Editor
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
