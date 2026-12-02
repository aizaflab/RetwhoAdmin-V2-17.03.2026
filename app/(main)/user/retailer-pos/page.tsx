"use client";

import { Suspense } from "react";

import { RetailerPosPage } from "@/components/modules/retailer-pos";

export default function RetailerPosRoute() {
  // The chosen store is read from the address, which needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <RetailerPosPage />
    </Suspense>
  );
}
