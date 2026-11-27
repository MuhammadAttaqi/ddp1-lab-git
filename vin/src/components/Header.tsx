import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { AddCourseButton } from "./AddCourseButton";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-brandink">
            <GraduationCap className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">Review Matkul</span>
        </Link>
        <div className="flex items-center gap-2">
          <AddCourseButton variant="secondary" compactOnMobile />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
