import { lazy } from "react";

// Lazy loading de componentes pesados
export const LazySettings = lazy(() => import("../../app/(home)/settings/settings-page"));
export const LazyOrganization = lazy(() => import("../../app/(home)/organize/organize-page"));