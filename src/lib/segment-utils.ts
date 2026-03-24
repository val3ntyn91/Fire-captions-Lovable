import type { VideoSegment } from "./caption-context";

export interface PlayableSegment {
  start: number;
  end: number;
}

/**
 * Get the list of playable segments, sorted by start time.
 * If videoSegments is non-empty, uses those. Otherwise falls back to trimStart/trimEnd.
 */
export function getPlayableSegments(
  videoSegments: VideoSegment[],
  trimStart: number,
  trimEnd: number | null,
  duration: number
): PlayableSegment[] {
  if (videoSegments.length > 0) {
    return videoSegments
      .map(s => ({ start: s.start, end: s.end }))
      .sort((a, b) => a.start - b.start);
  }
  return [{ start: trimStart, end: trimEnd ?? duration }];
}

/**
 * Total effective duration of all playable segments.
 */
export function totalEffectiveDuration(segments: PlayableSegment[]): number {
  return segments.reduce((sum, s) => sum + (s.end - s.start), 0);
}

/**
 * Convert effective time (0-based continuous) to real video time.
 */
export function effectiveToReal(effectiveTime: number, segments: PlayableSegment[]): number {
  let remaining = effectiveTime;
  for (const seg of segments) {
    const segDur = seg.end - seg.start;
    if (remaining <= segDur) {
      return seg.start + remaining;
    }
    remaining -= segDur;
  }
  // Past end, return last segment's end
  const last = segments[segments.length - 1];
  return last ? last.end : 0;
}

/**
 * Convert real video time to effective time (0-based continuous).
 */
export function realToEffective(realTime: number, segments: PlayableSegment[]): number {
  let effective = 0;
  for (const seg of segments) {
    if (realTime < seg.start) {
      return effective;
    }
    if (realTime <= seg.end) {
      return effective + (realTime - seg.start);
    }
    effective += seg.end - seg.start;
  }
  return effective;
}

/**
 * Find which segment index a real time falls in, or -1 if in a gap.
 */
export function findSegmentIndex(realTime: number, segments: PlayableSegment[]): number {
  for (let i = 0; i < segments.length; i++) {
    if (realTime >= segments[i].start && realTime < segments[i].end) {
      return i;
    }
  }
  return -1;
}
