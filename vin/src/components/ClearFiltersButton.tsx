"use client";

import { btnSecondary } from "@/lib/ui";
import { CLEAR_FILTERS_EVENT } from "./FilterBar";

export function ClearFiltersButton() {
  return (
    <button type="button" className={btnSecondary} onClick={() => window.dispatchEvent(new Event(CLEAR_FILTERS_EVENT))}>
      Hapus filter
    </button>
  );
}
