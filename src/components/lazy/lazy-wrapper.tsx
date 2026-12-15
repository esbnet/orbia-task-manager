import { Suspense, lazy } from "react";

import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Lazy components para code splitting
export const LazySettings = lazy(() => import("../../app/(home)/settings/settings-page"));

interface LazyWrapperProps {
  children: React.ReactNode;
}

export function LazyWrapper({ children }: LazyWrapperProps) {
  return (
    <Suspense fallback={<LoadingSpinner variant="page" />}>
      {children}
    </Suspense>
  );
}