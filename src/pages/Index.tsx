import { useCaptionStore } from "@/lib/caption-context";
import { Navbar } from "@/components/layout/Navbar";
import { Stepper } from "@/components/layout/Stepper";
import { Step1Upload } from "@/components/steps/Step1Upload";
import { Step2VideoEdit } from "@/components/steps/Step2VideoEdit";
import { Step3Captions } from "@/components/steps/Step3Captions";
import { Step4Preview } from "@/components/steps/Step4Preview";
import { Step5Export } from "@/components/steps/Step5Export";

export default function Home() {
  const { currentStep } = useCaptionStore();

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
            Upload your video, edit it, add captions, and export — no audio needed.
          </p>
        </div>

        {currentStep === 1 && <Step1Upload />}
        {currentStep === 2 && <Step2VideoEdit />}
        {currentStep === 3 && <Step3Captions />}
        {currentStep === 4 && <Step4Preview />}
        {currentStep === 5 && <Step5Export />}
      </div>
    </div>
  );
}
