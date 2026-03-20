# Video Segment Features

This document describes the new video splitting and segment adjustment features added to Fire Captions.

## Features Implemented

### 1. Video Splitting Functionality

Users can now split their video into multiple segments at any point during playback:

- **Split Video Button**: A prominent "Split Video at Playhead" button is available in the preview step
- **Visual Timeline**: A visual timeline displays all video segments with clear boundaries
- **First Split**: Clicking split on an unsplit video creates two segments (before and after the playhead)
- **Subsequent Splits**: Clicking split on an existing segment divides that segment at the playhead position
- **Automatic Selection**: After splitting, the newly created segment after the split point is automatically selected

### 2. Segment Selection and Deletion

- **Click to Select**: Click any segment in the timeline or list to select it
- **Visual Indication**: Selected segments are highlighted with a primary color border and background
- **Delete Button**: When segments are selected, a delete button appears
- **Multi-Delete**: Delete selected segments to remove unwanted portions of the video

### 3. Adjustable Video Segments (Drag Edges & Split Points)

Each video segment has draggable edges for precise trimming, and split points can be adjusted:

- **Left Edge Handle**: Drag the left edge to adjust the segment start time
- **Right Edge Handle**: Drag the right edge to adjust the segment end time
- **Split Divider**: A draggable amber divider appears between consecutive segments where they meet
  - Drag the split divider left or right to adjust where the split occurs
  - Maintains synchronized boundaries - moving the divider adjusts both adjacent segments
- **Visual Handles**: Handles are highlighted on hover and visible on both edges of each segment
- **Boundary Constraints**: Segments cannot be dragged beyond their logical boundaries (0 to duration)
- **Minimum Duration**: Segments maintain a minimum duration of 0.1 seconds

### 4. Visual Timeline Display

The video segment timeline provides a comprehensive overview:

- **Proportional Segments**: Segments are displayed proportionally based on their duration
- **Playhead Indicator**: A vertical line shows the current playhead position
- **Segment List**: A scrollable list below the timeline shows all segments with their timecodes
- **Color Coding**:
  - Unselected segments: Accent color with transparency
  - Selected segments: Primary color highlight
  - Edge handles: Primary color for visibility

## User Workflow

1. **Navigate to Preview (Step 3)**
2. **Pause the video** at the desired split point
3. **Click "Split Video at Playhead"** to create segments
4. **Select segments** by clicking them in the timeline or list
5. **Delete unwanted segments** using the delete button
6. **Adjust segment boundaries** by:
   - Dragging the edge handles (left/right edges) to extend or trim segments
   - Dragging the split divider between segments to precisely position the split point
7. **Continue with export** once satisfied with the segments

## Advanced Adjustments

### Fine-tuning Split Points
After splitting a video, the amber split divider between segments allows you to fine-tune exactly where one segment ends and the next begins:
- Click and drag the divider left to extend the left segment and reduce the right segment
- Click and drag the divider right to reduce the left segment and extend the right segment
- This is useful for repositioning splits without creating new ones

### Example Scenario
1. Split a 10-second video at 5 seconds (creating two 5-second segments)
2. Decide the split should be at 4 seconds instead of 5 seconds
3. Instead of deleting and re-splitting, simply drag the amber divider left
4. The left segment now ends at 4 seconds, right segment starts at 4 seconds

## Technical Implementation

### New Components

- `VideoSegmentTimeline.tsx`: Main component for segment visualization and interaction
- Updated `caption-context.tsx`: Added video segment state management

### State Management

```typescript
interface VideoSegment {
  id: string;
  start: number;
  end: number;
  selected: boolean;
}
```

### Context Methods

- `addVideoSegment(start, end)`: Create a new segment
- `updateVideoSegment(id, updates)`: Update segment properties
- `removeVideoSegment(id)`: Delete a segment
- `selectVideoSegment(id)`: Select/deselect a segment
- `deleteSelectedSegments()`: Remove all selected segments

## Usage Notes

- Video must be paused to split
- Segments are automatically sorted by start time
- Dragging edge handles provides real-time visual feedback
- All changes are reflected immediately in the segment list and timeline
