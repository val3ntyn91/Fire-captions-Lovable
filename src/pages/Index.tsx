import { useCaptionStore } from "@/lib/caption-context";
import { Navbar } from "@/components/layout/Navbar";
import { Stepper } from "@/components/layout/Stepper";
import { Step1Combined } from "@/components/steps/Step1Combined";
import { Step4Preview } from "@/components/steps/Step4Preview";
import { Step5Export } from "@/components/steps/Step5Export";

export default function Home() {
  const { currentStep } = useCaptionStore();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Stepper />

      <div className="mx-auto w-full max-w-full px-2 sm:px-4 md:max-w-7xl pb-20">
        <div className="mb-10 text-center">
          <h1 className="mb-2 font-display text-2xl sm:text-3xl tracking-wider text-foreground md:text-4xl lg:text-5xl">
            Forge Your Captions
          </h1>
          <p className="text-muted-foreground">
            Upload your video, edit it, add captions, and export — no audio needed.
          </p>
        </div>

        {currentStep === 1 && <Step1Combined />}
        {currentStep === 2 && <Step4Preview />}
        {currentStep === 3 && <Step5Export />}
      </div>
    </div>
  );
}
