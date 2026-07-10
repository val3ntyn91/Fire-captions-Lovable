import type { CaptionSegment, StylePreset, VideoSegment } from './caption-context';
import { getPlayableSegments, totalEffectiveDuration, realToEffective, type PlayableSegment } from './segment-utils';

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

const BASE_Y_PCT = 75;
const GAP_PCT = 6;
const CAPTION_DELAY = 0.7;
const GROUP_STAGGER = 0.3;

function getGroupEndTime(groupId: string, captions: CaptionSegment[]): number {
  const groupCaps = captions.filter(c => c.groupId === groupId);
  const groupStart = Math.min(...groupCaps.map(c => c.start));
  let nextStart = Infinity;
  for (const cap of captions) {
    if (cap.groupId !== groupId && cap.start > groupStart) {
      nextStart = Math.min(nextStart, cap.start);
    }
  }
  if (nextStart === Infinity) {
    return Math.max(...groupCaps.map(c => getEffectiveEnd(c)));
  }
  return nextStart;
}

// Interpolate through a keyframe array based on progress [0..1]
function interpArray(arr: number[], progress: number): number {
  if (arr.length === 1) return arr[0];
  const p = Math.max(0, Math.min(1, progress));
  const segment = p * (arr.length - 1);
  const idx = Math.floor(segment);
  const frac = segment - idx;
  if (idx >= arr.length - 1) return arr[arr.length - 1];
  return arr[idx] + (arr[idx + 1] - arr[idx]) * frac;
}

interface AnimTransform {
  scale: number;
  scaleX: number;
  opacity: number;
  x: number;
  y: number;
  rotate: number;
  skewX: number;
}

function getAnimTransform(style: StylePreset, elapsed: number, chunkDur: number): AnimTransform {
  const result: AnimTransform = { scale: 1, scaleX: 1, opacity: 1, x: 0, y: 0, rotate: 0, skewX: 0 };
  
  // Animation duration for the intro effect
  let animDur = 0.3;
  
  switch (style) {
    case "bold-pop":
    case "karaoke": {
      animDur = 0.35;
      const p = Math.min(1, elapsed / animDur);
      result.scale = interpArray([0.3, 1.22, 1], p);
      result.opacity = Math.min(1, elapsed / 0.08);
      result.y = interpArray([14, 0], Math.min(1, elapsed / 0.15));
      break;
    }
    case "energetic-flicker": {
      animDur = 0.18;
      const p = Math.min(1, elapsed / animDur);
      result.opacity = interpArray([0, 1, 0.65, 1], p);
      result.rotate = interpArray([-4, 3, 0], p);
      result.scale = interpArray([0.85, 1.06, 1], p);
      break;
    }
    case "slide-in": {
      animDur = 0.3;
      const p = Math.min(1, elapsed / animDur);
      // spring-like ease
      const ease = 1 - Math.pow(1 - p, 3);
      result.x = -90 * (1 - ease);
      result.opacity = Math.min(1, elapsed / 0.1);
      break;
    }
    case "zoom-pulse": {
      animDur = 0.42;
      const p = Math.min(1, elapsed / animDur);
      result.scale = interpArray([0, 1.35, 0.92, 1.06, 1], p);
      result.opacity = Math.min(1, elapsed / 0.08);
      break;
    }
    case "shake": {
      animDur = 0.32;
      const p = Math.min(1, elapsed / animDur);
      result.opacity = Math.min(1, elapsed / 0.06);
      result.x = interpArray([0, -7, 7, -5, 5, -3, 3, 0], p);
      break;
    }
    case "bounce-drop": {
      animDur = 0.5;
      const p = Math.min(1, elapsed / animDur);
      result.y = interpArray([-60, 8, -4, 2, 0], p);
      result.opacity = Math.min(1, elapsed / 0.08);
      break;
    }
    case "glitch": {
      animDur = 0.3;
      const p = Math.min(1, elapsed / animDur);
      result.opacity = interpArray([0, 1, 0.4, 1], p);
      result.x = interpArray([-12, 8, -4, 0], p);
      break;
    }
    case "wave": {
      animDur = 0.5;
      const p = Math.min(1, elapsed / animDur);
      result.y = interpArray([20, -6, 3, -1, 0], p);
      result.opacity = Math.min(1, elapsed / 0.08);
      result.rotate = interpArray([-3, 2, -1, 0], p);
      break;
    }
    case "neon-glow": {
      animDur = 0.4;
      const p = Math.min(1, elapsed / animDur);
      result.opacity = interpArray([0, 1, 0.7, 1], p);
      result.scale = interpArray([0.9, 1.05, 1], p);
      break;
    }
    case "spin-in": {
      animDur = 0.4;
      const p = Math.min(1, elapsed / animDur);
      const ease = 1 - Math.pow(1 - p, 3);
      result.rotate = -180 * (1 - ease);
      result.scale = ease;
      result.opacity = Math.min(1, elapsed / 0.08);
      break;
    }
    case "elastic": {
      animDur = 0.45;
      const p = Math.min(1, elapsed / animDur);
      result.scaleX = interpArray([0, 1.3, 0.85, 1.1, 1], p);
      result.opacity = Math.min(1, elapsed / 0.08);
      break;
    }
    case "fade-scale": {
      animDur = 0.35;
      const p = Math.min(1, elapsed / animDur);
      result.opacity = p;
      result.scale = interpArray([1.4, 1], p);
      break;
    }
    case "stomp": {
      animDur = 0.25;
      const p = Math.min(1, elapsed / animDur);
      result.scale = interpArray([3, 0.9, 1.05, 1], p);
      result.opacity = Math.min(1, elapsed / 0.05);
      break;
    }
    case "clean-modern":
    case "typewriter":
    default: {
      animDur = 0.12;
      result.opacity = Math.min(1, elapsed / animDur);
      break;
    }
  }
  
  return result;
}

function drawCaptionsOnFrame(
  ctx: CanvasRenderingContext2D,
  captions: CaptionSegment[],
  rawT: number,
  canvasW: number,
  canvasH: number
) {
  const scale = canvasW / 270;
  const t = rawT - CAPTION_DELAY;
  if (t < 0) return;

  // Track per-chunk appearance times for animations
  const chunkAppearKey = new Map<string, number>();

  // Gather active captions
  interface ActiveCap { cap: CaptionSegment; appearTime: number; }
  const active: ActiveCap[] = [];
  for (const cap of captions) {
    if (cap.groupId) {
      const groupCaps = captions.filter(c => c.groupId === cap.groupId);
      groupCaps.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
      const idx = groupCaps.indexOf(cap);
      const staggeredStart = cap.start + idx * GROUP_STAGGER;
      const groupEnd = getGroupEndTime(cap.groupId, captions);
      if (t >= staggeredStart && t < groupEnd) {
        active.push({ cap, appearTime: staggeredStart });
      }
    } else {
      const effEnd = getEffectiveEnd(cap);
      if (t >= cap.start && t < effEnd) {
        active.push({ cap, appearTime: cap.start });
      }
    }
  }

  // Build position map
  const posMap = new Map<string, number>();
  const grouped = new Map<string, CaptionSegment[]>();
  const ungrouped: CaptionSegment[] = [];
  for (const { cap } of active) {
    if (cap.groupId) {
      const arr = grouped.get(cap.groupId) || [];
      arr.push(cap);
      grouped.set(cap.groupId, arr);
    } else {
      ungrouped.push(cap);
    }
  }
  for (const cap of ungrouped) {
    posMap.set(cap.id, BASE_Y_PCT);
  }
  for (const [, group] of grouped) {
    group.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
    const totalHeight = group.length * GAP_PCT;
    const startY = BASE_Y_PCT - totalHeight / 2 + GAP_PCT / 2;
    group.forEach((cap, i) => {
      posMap.set(cap.id, startY + i * GAP_PCT);
    });
  }

  for (const { cap, appearTime } of active) {
    const yPct = posMap.get(cap.id) ?? BASE_Y_PCT;

    const chunks = getChunks(cap.text);
    const chunkDur = getChunkDur(cap);
    const chunkIdx = Math.min(Math.floor((t - cap.start) / chunkDur), chunks.length - 1);
    let displayText = chunks[chunkIdx] ?? "";

    // Elapsed time since this specific chunk appeared
    const chunkStart = cap.start + chunkIdx * chunkDur;
    const chunkElapsed = Math.max(0, t - chunkStart);

    if (cap.style === "typewriter") {
      const visibleCount = Math.min(displayText.length, Math.floor(chunkElapsed / 0.05) + 1);
      displayText = displayText.slice(0, visibleCount);
    }

    // Auto-scale font
    const charCount = displayText.length;
    let fontSize = Math.max(10, Math.round(cap.fontSize * scale));
    if (charCount > 12) fontSize = Math.max(10, Math.round(fontSize * (12 / charCount)));
    else if (charCount > 8) fontSize = Math.max(10, Math.round(fontSize * 0.85));

    const fontName = FONT_CSS[cap.fontFamily ?? "russo-one"] ?? "'Russo One'";
    const textToRender = cap.capitalize ? displayText.toUpperCase() : displayText;

    if (!textToRender) continue;

    const baseX = (50 / 100) * canvasW;
    const baseY = (yPct / 100) * canvasH;

    // Get animation transform based on time since chunk appeared
    const anim = getAnimTransform(cap.style, chunkElapsed, chunkDur);

    const fillColor = cap.style === "karaoke"
      ? (cap.highlightColor || "#FFE033")
      : (cap.color || "#ffffff");

    ctx.save();
    ctx.globalAlpha = anim.opacity;
    ctx.font = `bold ${fontSize}px ${fontName}, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    // Apply transforms
    ctx.translate(baseX + anim.x * scale, baseY + anim.y * scale);
    ctx.rotate((anim.rotate * Math.PI) / 180);
    ctx.scale(anim.scale * anim.scaleX, anim.scale);
    
    if (anim.skewX !== 0) {
      ctx.transform(1, 0, Math.tan((anim.skewX * Math.PI) / 180), 1, 0, 0);
    }

    // Special effects
    const isNeon = cap.style === "neon-glow";
    const isGlitch = cap.style === "glitch";

    if (isNeon) {
      // Neon glow layers
      const glowColor = fillColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = fontSize * 0.8;
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = Math.max(2, fontSize * 0.15);
      ctx.strokeText(textToRender, 0, 0);
      ctx.fillStyle = glowColor;
      ctx.fillText(textToRender, 0, 0);
      // Second pass for stronger glow
      ctx.shadowBlur = fontSize * 0.4;
      ctx.fillText(textToRender, 0, 0);
      ctx.shadowBlur = 0;
    } else if (isGlitch && chunkElapsed < 0.3) {
      const glitchIntensity = Math.max(0, 1 - chunkElapsed / 0.3);
      const offset = Math.round(4 * glitchIntensity * scale);
      
      ctx.globalAlpha = anim.opacity * 0.7;
      ctx.fillStyle = "#ff0040";
      ctx.fillText(textToRender, -offset, -offset * 0.5);
      
      ctx.fillStyle = "#00ffff";
      ctx.fillText(textToRender, offset, offset * 0.5);
      
      ctx.globalAlpha = anim.opacity;
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = Math.max(2, fontSize * 0.15);
      ctx.strokeText(textToRender, 0, 0);
      ctx.fillStyle = fillColor;
      ctx.fillText(textToRender, 0, 0);
    } else {
      // Standard rendering with outline
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = Math.max(2, fontSize * 0.15);
      ctx.strokeText(textToRender, 0, 0);
      ctx.fillStyle = fillColor;
      ctx.fillText(textToRender, 0, 0);
    }

    ctx.restore();
  }
}

async function remuxWebMToMP4WithMetadata(webmBlob: Blob): Promise<Blob> {
  try {
    // Just return WebM as-is for now - it has proper metadata
    console.log('Using WebM directly with proper duration metadata');
    return webmBlob;
  } catch (err) {
    console.error('Remux failed:', err);
    throw err;
  }
}

export async function exportVideoWithCaptions(
  videoFile: File,
  captions: CaptionSegment[],
  resolution: '720p' | '1080p' | '4k',
  onProgress: (progress: number) => void,
  trimStart = 0,
  trimEnd?: number | null,
  videoSegments: VideoSegment[] = []
): Promise<{ url: string; mimeType: string }> {
  console.log('Starting export...');

  let canvasW = 405;
  let canvasH = 720;
  let bitrate = 3_000_000;

  if (resolution === '1080p') {
    canvasW = 608;
    canvasH = 1080;
    bitrate = 6_000_000;
  } else if (resolution === '4k') {
    canvasW = 1080;
    canvasH = 1920;
    bitrate = 12_000_000;
  }

  // Load and prepare video
  const video = document.createElement('video');
  video.src = URL.createObjectURL(videoFile);
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Video metadata timeout")), 10000);
    video.onloadedmetadata = () => {
      clearTimeout(timeout);
      resolve();
    };
    video.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Failed to load video"));
    };
    video.load();
  });

  const segments = getPlayableSegments(videoSegments, trimStart, trimEnd ?? null, video.duration);
  const totalDur = totalEffectiveDuration(segments);
  console.log('Total effective duration:', totalDur, 'segments:', segments.length);

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  // Use WebM for recording
  const mimeType = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ].find(t => MediaRecorder.isTypeSupported(t)) ?? 'video/webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: bitrate,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<{ url: string; mimeType: string }>((resolve, reject) => {
    let isFinished = false;
    let stuckCounter = 0;
    let lastTime = 0;

    recorder.onstop = () => {
      try {
        console.log('Recorder stopped, total frames:', frameCount);
        const blob = new Blob(chunks, { type: 'video/webm' });
        console.log('Blob size:', blob.size);
        onProgress(100);
        resolve({ url: URL.createObjectURL(blob), mimeType: 'video/webm' });
      } catch (err) {
        reject(err);
      }
    };

    recorder.onerror = (e) => {
      console.error('Recorder error:', e.error);
      reject(new Error(`MediaRecorder error: ${e.error}`));
    };

    let currentSegIdx = 0;
    let frameCount = 0;
    const MAX_FRAMES = Math.ceil(totalDur * 30 * 1.5); // Allow 1.5x duration worth of frames max
    const STUCK_THRESHOLD = 30; // Frames without time advance

    const finishExport = () => {
      if (isFinished) return;
      isFinished = true;
      console.log('Finishing export, frames rendered:', frameCount);
      video.pause();
      // Give recorder a moment to flush
      setTimeout(() => {
        recorder.stop();
      }, 100);
    };

    const renderLoop = () => {
      if (isFinished) return;

      // Safety: prevent infinite loops
      if (frameCount > MAX_FRAMES) {
        console.warn('Max frames reached, finishing export');
        finishExport();
        return;
      }

      const t = video.currentTime;
      const seg = segments[currentSegIdx];

      // Finished all segments
      if (!seg) {
        console.log('All segments complete');
        finishExport();
        return;
      }

      // Detect if stuck (time not advancing)
      if (Math.abs(t - lastTime) < 0.001) {
        stuckCounter++;
        if (stuckCounter > STUCK_THRESHOLD) {
          console.warn('Video appears stuck, finishing export');
          finishExport();
          return;
        }
      } else {
        stuckCounter = 0;
        lastTime = t;
      }

      // Check if reached end of segment
      if (t >= seg.end - 0.05) {
        currentSegIdx++;
        if (currentSegIdx >= segments.length) {
          console.log('Reached end of all segments');
          finishExport();
          return;
        }

        // Move to next segment
        console.log('Moving to segment', currentSegIdx, 'at time', segments[currentSegIdx].start);
        video.currentTime = segments[currentSegIdx].start;
        stuckCounter = 0;
        requestAnimationFrame(renderLoop);
        return;
      }

      // Draw frame
      ctx.drawImage(video, 0, 0, canvasW, canvasH);
      const effT = realToEffective(t, segments);
      drawCaptionsOnFrame(ctx, captions, effT, canvasW, canvasH);

      // Update progress
      const percent = Math.round((effT / totalDur) * 100);
      onProgress(Math.min(99, percent));

      frameCount++;
      requestAnimationFrame(renderLoop);
    };

    // Start recording and playback
    recorder.start(100);
    console.log('Recorder started, total duration:', totalDur, 'max frames:', MAX_FRAMES);

    // Use timeupdate to drive the render loop instead of just requestAnimationFrame
    video.addEventListener('timeupdate', () => {
      if (!isFinished && frameCount < MAX_FRAMES) {
        renderLoop();
      }
    });

    // Also use requestAnimationFrame as backup
    const loop = () => {
      if (!isFinished && frameCount < MAX_FRAMES) {
        requestAnimationFrame(loop);
      }
    };

    // Start from first segment
    if (segments.length === 0) {
      reject(new Error('No segments to export'));
      return;
    }

    video.currentTime = segments[0].start;

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        console.log('Video playing');
        requestAnimationFrame(loop);
      }).catch((err) => {
        console.error('Play failed:', err);
        reject(err);
      });
    } else {
      // Fallback for older browsers
      video.onplay = () => {
        console.log('Video playing');
        requestAnimationFrame(loop);
      };
      video.play().catch((err) => {
        console.error('Play failed:', err);
        reject(err);
      });
    }
  });
}
