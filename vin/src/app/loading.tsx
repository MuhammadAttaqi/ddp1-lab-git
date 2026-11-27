import { CourseGridSkeleton } from "@/components/CourseGrid";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <CourseGridSkeleton />
    </div>
  );
}
