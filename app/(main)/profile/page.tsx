"use client";

import { Suspense } from "react";
import { ProfilePage } from "@/components/modules/profile";

// The signed-in admin's or employee's own account: basic profile, password,
// two-factor authentication and sign-in history.
export default function ProfileRoute() {
  return (
    <Suspense>
      <ProfilePage />
    </Suspense>
  );
}
