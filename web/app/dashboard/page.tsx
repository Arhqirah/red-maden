"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getToken } from "@/lib/api";

// Midlertidig side – dashboardet bygges i de næste commits
export default function DashboardPage() {
  const router = useRouter();
  useEffect(() => {
    if (!getToken()) router.replace("/");
  }, [router]);

  return (
    <main>
      <h1>Du er logget ind</h1>
    </main>
  );
}
