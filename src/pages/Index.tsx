import { useCaptionStore } from "@/lib/caption-context";
import { Navbar } from "@/components/layout/Navbar";
import { Stepper } from "@/components/layout/Stepper";
import { Step1Editor } from "@/components/steps/Step1Editor";
import { Step2Upload } from "@/components/steps/Step2Upload";
import { Step3Preview } from "@/components/steps/Step3Preview";
import { Step4Export } from "@/components/steps/Step4Export";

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
            Type your captions, upload your video, and get TikTok-ready animated text — no audio needed.
          </p>
        </div>

        {currentStep === 1 && <Step1Editor />}
        {currentStep === 2 && <Step2Upload />}
        {currentStep === 3 && <Step3Preview />}
        {currentStep === 4 && <Step4Export />}
      </div>
    </div>
  );
}
