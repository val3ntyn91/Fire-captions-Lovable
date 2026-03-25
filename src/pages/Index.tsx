import { useCaptionStore } from "@/lib/caption-context";
import { Navbar } from "@/components/layout/Navbar";
import { Stepper } from "@/components/layout/Stepper";
import { UnifiedEditor } from "@/components/steps/UnifiedEditor";
import { Step2VideoEdit } from "@/components/steps/Step2VideoEdit";
import { Step5Export } from "@/components/steps/Step5Export";

export default function Home() {
  const { currentStep } = useCaptionStore();
  console.log("[v0] Index page rendering, currentStep:", currentStep);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Stepper />

      <div className="mx-auto max-w-7xl px-4 pb-20">
        <div className="mb-10 text-center">
          <h1 className="mb-2 font-display text-4xl tracking-wider text-foreground md:text-5xl">
            Forge Your Captions
          </h1>
          <p className="text-muted-foreground">
            Upload your video, add captions, preview, and export — all in one place.
          </p>
        </div>

        {currentStep === 1 && <UnifiedEditor />}
        {currentStep === 2 && <Step2VideoEdit />}
        {currentStep === 3 && <Step5Export />}
      </div>
    </div>
  );
}
