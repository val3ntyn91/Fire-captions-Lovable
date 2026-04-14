import { Flame } from "lucide-react";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-full px-2 sm:px-4 md:px-6 items-center justify-between">
        <div className="flex items-center gap-1 sm:gap-2">
          <Flame className="h-5 sm:h-7 w-5 sm:w-7 text-primary" />
          <span className="font-display text-sm sm:text-xl tracking-wider text-foreground">
            FIRE CAPTIONS
          </span>
        </div>
      </div>
    </nav>
  );
}
