import type { CaptionSegment } from './caption-context';

const MAX_CHARS = 20;

function getChunks(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    const w = word.slice(0, MAX_CHARS);
    if (!current) { current = w; }
    else if ((current + " " + w).length <= MAX_CHARS) { current += " " + w; }
    else { chunks.push(current); current = w; }
  }
  if (current) chunks.push(current);
  return chunks;
}

function getChunkDur(cap: CaptionSegment): number {
  return (cap.wordDuration !== null && cap.wordDuration > 0) ? cap.wordDuration : 1.2;
}

function getEffectiveEnd(cap: CaptionSegment): number {
  return cap.start + getChunks(cap.text).length * getChunkDur(cap);
}

const FONT_CSS: Record<string, string> = {
  "russo-one": "'Russo One'",
  "bebas-neue": "'Bebas Neue'",
  "anton": "Anton",
  "bangers": "Bangers",
  "oswald": "Oswald",
  "permanent-marker": "'Permanent Marker'",
  "inter": "Inter",
  "righteous": "Righteous",
  "bungee": "Bungee",
  "passion-one": "'Passion One'",
  "black-ops-one": "'Black Ops One'",
  "alfa-slab": "'Alfa Slab One'",
  "monoton": "Monoton",
};

const CAPS_FONTS = new Set(["russo-one", "bebas-neue", "anton", "bangers", "oswald", "bungee", "passion-one", "black-ops-one", "alfa-slab"]);

const LINGER_DURATION = 1;
const BASE_Y_PCT = 75;
const TOP_Y_PCT = 58;

function drawCaptionsOnFrame(
  ctx: CanvasRenderingContext2D,
  captions: CaptionSegment[],
  t: number,
  canvasW: number,
  canvasH: number
) {
  const scale = canvasW / 270;

  // Gather active + lingering captions
  const active: Array<{ cap: CaptionSegment; isLingering: boolean; lingerProgress: number }> = [];
  for (const cap of captions) {
    const effEnd = getEffectiveEnd(cap);
    if (t >= cap.start && t < effEnd) {
      active.push({ cap, isLingering: false, lingerProgress: 0 });
    } else if (t >= effEnd && t < effEnd + LINGER_DURATION) {
      active.push({ cap, isLingering: true, lingerProgress: (t - effEnd) / LINGER_DURATION });
    }
  }
  active.sort((a, b) => a.cap.start - b.cap.start);

  // Assign Y positions
  for (let i = 0; i < active.length; i++) {
    const { cap, isLingering, lingerProgress } = active[i];
    let yPct = BASE_Y_PCT;
    if (active.length >= 2) {
      // Find the newest non-lingering index
      let bottomIdx = active.length - 1;
      for (let j = active.length - 1; j >= 0; j--) {
        if (!active[j].isLingering) { bottomIdx = j; break; }
      }
      yPct = i === bottomIdx ? BASE_Y_PCT : TOP_Y_PCT;
    }

    const chunks = getChunks(cap.text);
    const chunkDur = getChunkDur(cap);
    const chunkIdx = Math.min(Math.floor((t - cap.start) / chunkDur), chunks.length - 1);
    let displayText = chunks[chunkIdx] ?? "";

    if (cap.style === "typewriter") {
      const timeInChunk = Math.max(0, t - (cap.start + chunkIdx * chunkDur));
      const visibleCount = Math.min(displayText.length, Math.floor(timeInChunk / 0.05) + 1);
      displayText = displayText.slice(0, visibleCount);
    }

    // Auto-scale font for longer text
    const charCount = displayText.length;
    let fontSize = Math.max(10, Math.round(cap.fontSize * scale));
    if (charCount > 12) fontSize = Math.max(10, Math.round(fontSize * (12 / charCount)));
    else if (charCount > 8) fontSize = Math.max(10, Math.round(fontSize * 0.85));

    const fontName = FONT_CSS[cap.fontFamily ?? "russo-one"] ?? "'Russo One'";
    const needsCaps = CAPS_FONTS.has(cap.fontFamily ?? "russo-one");
    const textToRender = needsCaps ? displayText.toUpperCase() : displayText;

    const x = (50 / 100) * canvasW; // always centered
    const y = (yPct / 100) * canvasH;

    const alpha = isLingering ? Math.max(0, 1 - lingerProgress) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${fontSize}px ${fontName}, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "#000000";
    ctx.lineWidth = Math.max(2, fontSize * 0.15);
    ctx.strokeText(textToRender, x, y);

    const fillColor = cap.style === "karaoke"
      ? (cap.highlightColor || "#FFE033")
      : (cap.color || "#ffffff");
    ctx.fillStyle = fillColor;
    ctx.fillText(textToRender, x, y);

    ctx.restore();
  }
}

export async function exportVideoWithCaptions(
  videoFile: File,
  captions: CaptionSegment[],
  resolution: '720p' | '1080p',
  onProgress: (progress: number) => void
): Promise<{ url: string; mimeType: string }> {
  const canvasW = resolution === '1080p' ? 608 : 405;
  const canvasH = resolution === '1080p' ? 1080 : 720;

  const video = document.createElement('video');
  video.src = URL.createObjectURL(videoFile);
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Failed to load video for export"));
    video.load();
  });

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  const mimeType = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ].find(t => MediaRecorder.isTypeSupported(t)) ?? 'video/webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: resolution === '1080p' ? 6_000_000 : 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  return new Promise<{ url: string; mimeType: string }>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType.split(';')[0] });
      resolve({ url: URL.createObjectURL(blob), mimeType: mimeType.split(';')[0] });
    };
    recorder.onerror = (e) => reject(e);

    recorder.start(200);
    video.currentTime = 0;

    const duration = video.duration;

    const renderLoop = () => {
      const t = video.currentTime;
      ctx.drawImage(video, 0, 0, canvasW, canvasH);
      drawCaptionsOnFrame(ctx, captions, t, canvasW, canvasH);
      onProgress(Math.min(99, Math.round((t / duration) * 100)));

      if (video.ended || t >= duration - 0.05) {
        setTimeout(() => {
          recorder.stop();
          video.pause();
          onProgress(100);
        }, 400);
        return;
      }
      requestAnimationFrame(renderLoop);
    };

    video.onplay = () => requestAnimationFrame(renderLoop);
    video.onerror = () => reject(new Error("Video playback error during export"));
    video.play().catch(reject);
  });
}
