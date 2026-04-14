import { useRef, useEffect, useState } from "react";
import { useCaptionStore, type VideoSegment } from "@/lib/caption-context";
import { Scissors, Trash2, GripVertical, ChevronLeft, ChevronRight } from "lucide-react";
import { formatTime } from "@/lib/format-time";

interface VideoSegmentTimelineProps {
  duration: number;
  currentTime: number;
  isPaused: boolean;
  onSplitVideo: () => void;
  onSplitPointChange?: (segmentId: string, newSplitTime: number) => void;
}

export function VideoSegmentTimeline({
  duration,
  currentTime,
  isPaused,
  onSplitVideo
}: VideoSegmentTimelineProps) {
  const {
    videoSegments,
    updateVideoSegment,
    selectVideoSegment,
    deleteSelectedSegments
  } = useCaptionStore();

  const timelineRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{
    segmentId: string;
    edge: 'start' | 'end';
    initialX: number;
    initialValue: number;
  } | null>(null);
  const [draggingSplitDivider, setDraggingSplitDivider] = useState<{
    leftSegmentId: string;
    rightSegmentId: string;
    initialX: number;
    splitTime: number;
  } | null>(null);

  useEffect(() => {
    if (!dragging && !draggingSplitDivider) return;

    // Lock body scroll during drag
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleMove = (clientX: number) => {
      if (!timelineRef.current) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percent = Math.max(0, Math.min(1, x / rect.width));
      const newTime = percent * duration;

      if (draggingSplitDivider) {
        const leftSegment = videoSegments.find(s => s.id === draggingSplitDivider.leftSegmentId);
        const rightSegment = videoSegments.find(s => s.id === draggingSplitDivider.rightSegmentId);

        if (leftSegment && rightSegment) {
          const clampedTime = Math.max(
            leftSegment.start + 0.1,
            Math.min(rightSegment.end - 0.1, newTime)
          );

          updateVideoSegment(draggingSplitDivider.leftSegmentId, { end: clampedTime });
          updateVideoSegment(draggingSplitDivider.rightSegmentId, { start: clampedTime });
        }
        return;
      }

      if (dragging) {
        const segment = videoSegments.find(s => s.id === dragging.segmentId);
        if (!segment) return;

        if (dragging.edge === 'start') {
          const clampedStart = Math.max(0, Math.min(newTime, segment.end - 0.1));
          updateVideoSegment(dragging.segmentId, { start: clampedStart });
        } else {
          const clampedEnd = Math.min(duration, Math.max(newTime, segment.start + 0.1));
          updateVideoSegment(dragging.segmentId, { end: clampedEnd });
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      handleMove(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length > 0) {
        handleMove(e.touches[0].clientX);
      }
    };

    const handleEnd = () => {
      setDragging(null);
      setDraggingSplitDivider(null);
      document.body.style.overflow = originalOverflow;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
      document.body.style.overflow = originalOverflow;
    };
  }, [dragging, draggingSplitDivider, duration, videoSegments, updateVideoSegment]);

  const handleEdgeDragStart = (e: React.MouseEvent | React.TouchEvent, segmentId: string, edge: 'start' | 'end') => {
    e.preventDefault();
    e.stopPropagation();

    const segment = videoSegments.find(s => s.id === segmentId);
    if (!segment) return;

    const clientX = 'clientX' in e ? e.clientX : e.touches[0].clientX;

    setDragging({
      segmentId,
      edge,
      initialX: clientX,
      initialValue: edge === 'start' ? segment.start : segment.end,
    });
  };

  const handleSegmentClick = (segmentId: string) => {
    const segment = videoSegments.find(s => s.id === segmentId);
    if (!segment) return;

    selectVideoSegment(segment.selected ? null : segmentId);
  };

  const selectedSegments = videoSegments.filter(s => s.selected);
  const hasSelection = selectedSegments.length > 0;

  return (
    <div className="w-full max-w-[270px] space-y-2">
      {/* Segment Timeline */}
      {videoSegments.length > 0 && (
      <div className="rounded-xl border border-border bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Video Segments ({videoSegments.length})
          </p>
          {hasSelection && (
            <button
              onClick={deleteSelectedSegments}
              className="flex items-center gap-1 rounded-lg bg-destructive/20 px-2 py-1 text-[10px] font-bold text-destructive transition-colors hover:bg-destructive/30"
              title="Delete selected segments"
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          )}
        </div>

        {/* Visual timeline */}
        <div
          ref={timelineRef}
          className="relative h-16 w-full rounded-lg bg-secondary touch-none"
        >
          {/* Playhead indicator */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-red-500 z-20 shadow-lg shadow-red-500/50"
            style={{ left: `${(currentTime / duration) * 100}%` }}
          />

          {/* Segments */}
          {videoSegments.map((segment, idx) => {
            const leftPercent = (segment.start / duration) * 100;
            const widthPercent = ((segment.end - segment.start) / duration) * 100;
            const nextSegment = idx < videoSegments.length - 1 ? videoSegments[idx + 1] : null;

            return (
              <div key={segment.id}>
                <div
                  className={`absolute top-0.5 bottom-0.5 rounded transition-all cursor-pointer shadow-md flex items-center justify-center group ${
                    segment.selected
                      ? 'bg-primary/60 border-2 border-primary shadow-lg shadow-primary/50'
                      : 'bg-accent/35 border-2 border-accent/60 hover:bg-accent/50 hover:border-accent hover:shadow-lg hover:shadow-accent/40'
                  }`}
                  style={{
                    left: `${leftPercent}%`,
                    width: `${widthPercent}%`,
                  }}
                  onClick={() => handleSegmentClick(segment.id)}
                >
                  {/* Center label when selected */}
                  {segment.selected && (
                    <span className="text-[9px] font-bold text-primary-foreground opacity-70 whitespace-nowrap px-1">
                      Drag edges to trim
                    </span>
                  )}
                  {/* Left edge handle - visible when selected */}
                  {segment.selected && (
                    <div
                      className="absolute left-0 top-0 bottom-0 w-5 cursor-ew-resize bg-primary hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-primary/60 rounded-l flex items-center justify-center group touch-none"
                      onMouseDown={(e) => handleEdgeDragStart(e, segment.id, 'start')}
                      onTouchStart={(e) => handleEdgeDragStart(e, segment.id, 'start')}
                      title="Drag to adjust start time"
                    >
                      <ChevronLeft className="h-4 w-4 text-primary-foreground opacity-80 group-hover:opacity-100 pointer-events-none" />
                    </div>
                  )}

                  {/* Right edge handle - visible when selected */}
                  {segment.selected && (
                    <div
                      className="absolute right-0 top-0 bottom-0 w-5 cursor-ew-resize bg-primary hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-primary/60 rounded-r flex items-center justify-center group touch-none"
                      onMouseDown={(e) => handleEdgeDragStart(e, segment.id, 'end')}
                      onTouchStart={(e) => handleEdgeDragStart(e, segment.id, 'end')}
                      title="Drag to adjust end time"
                    >
                      <ChevronRight className="h-4 w-4 text-primary-foreground opacity-80 group-hover:opacity-100 pointer-events-none" />
                    </div>
                  )}
                </div>

                {/* Split divider (between consecutive segments) */}
                {nextSegment && segment.end === nextSegment.start && (
                  <div
                    className="absolute top-0 bottom-0 w-6 cursor-col-resize bg-amber-400/80 hover:bg-amber-400 transition-all z-10 shadow-lg shadow-amber-400/40 hover:shadow-amber-400/60 hover:w-8 touch-none"
                    style={{ left: `${(segment.end / duration) * 100}%`, transform: 'translateX(-50%)' }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDraggingSplitDivider({
                        leftSegmentId: segment.id,
                        rightSegmentId: nextSegment.id,
                        initialX: e.clientX,
                        splitTime: segment.end,
                      });
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.touches.length > 0) {
                        setDraggingSplitDivider({
                          leftSegmentId: segment.id,
                          rightSegmentId: nextSegment.id,
                          initialX: e.touches[0].clientX,
                          splitTime: segment.end,
                        });
                      }
                    }}
                    title="Drag to adjust split point"
                  >
                    <GripVertical className="absolute top-1/2 left-1/2 h-5 w-5 transform -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-lg pointer-events-none" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Segment list */}
        <div className="mt-2 max-h-24 space-y-1 overflow-y-auto">
          {videoSegments.map((segment, idx) => (
            <div
              key={segment.id}
              className={`flex items-center justify-between rounded px-2 py-1 text-[10px] transition-colors cursor-pointer ${
                segment.selected
                  ? 'bg-primary/20 text-primary'
                  : 'bg-secondary hover:bg-secondary/70'
              }`}
              onClick={() => handleSegmentClick(segment.id)}
            >
              <span className="font-bold">Segment {idx + 1}</span>
              <span className="text-muted-foreground">
                {formatTime(segment.start)} - {formatTime(segment.end)}
              </span>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Split Video Button */}
      <button
        onClick={onSplitVideo}
        disabled={!isPaused}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-30"
        title="Split video at playhead position"
      >
        <Scissors className="h-4 w-4" />
        Split Video at Playhead
      </button>

      {videoSegments.length === 0 && (
        <p className="text-center text-xs text-muted-foreground">
          Click Split Video to create segments. Then select and delete unwanted portions.
        </p>
      )}

      {videoSegments.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          Click a segment to select it, then drag the handles on its edges to adjust timing.
        </p>
      )}
    </div>
  );
}
