import { useCaptionStore } from "@/lib/caption-context";
import { Check, Edit3, UploadCloud, PlaySquare, Download, Scissors } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, label: "Captions", icon: Edit3 },
  { num: 2, label: "Upload", icon: UploadCloud },
  { num: 3, label: "Video Editor", icon: Scissors },
  { num: 4, label: "Preview", icon: PlaySquare },
  { num: 5, label: "Export", icon: Download },
];

export function Stepper() {
  const { currentStep } = useCaptionStore();

  return (
    <div className="relative mx-auto flex max-w-xl items-center justify-between px-4 py-6">
      {/* Background track */}
      <div className="absolute left-[12%] right-[12%] top-1/2 h-1 -translate-y-1/2 rounded-full bg-secondary" />

      {/* Progress track */}
      <div
        className="absolute left-[12%] top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary transition-all duration-500"
        style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 76}%` }}
      />

      {STEPS.map((step) => {
        const isCompleted = step.num < currentStep;
        const isCurrent = step.num === currentStep;
        const Icon = step.icon;

        return (
          <div key={step.num} className="relative z-10 flex flex-col items-center gap-1.5">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                isCompleted && "border-primary bg-primary",
                isCurrent && "border-primary bg-background shadow-lg shadow-primary/30",
                !isCompleted && !isCurrent && "border-border bg-background"
              )}
            >
              {isCompleted ? (
                <Check className="h-5 w-5 text-primary-foreground" />
              ) : (
                <Icon
                  className={cn(
                    "h-5 w-5",
                    isCurrent ? "text-primary" : "text-muted-foreground"
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                "text-xs font-bold uppercase tracking-wider",
                isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
