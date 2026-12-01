"use client";

import { usePathname } from "next/navigation";

import { InvoicePageLoadingSkeleton } from "@/app/(main)/(app)/loading";
import { getRouteTemplate } from "@/utils/invoice-app-url";

/**
 * The route-level loading skeleton (`loading.tsx`) for the template of the current route.
 *
 * `loading.tsx` is shared by `/` and `/stripe-template` and gets no params, so the
 * template comes from the pathname, which is known while each route is prerendered.
 */
export function RouteInvoicePageLoadingSkeleton() {
  const pathname = usePathname();

  return (
    <InvoicePageLoadingSkeleton
      template={getRouteTemplate(pathname)}
      isPageHeading={false}
    />
  );
}
