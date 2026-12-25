"use client";

import Link from "next/link";
import { useConvexAuth } from "convex/react";
import LoadErrorBoundary from "@/components/LoadErrorBoundary";
import PageShell from "@/components/PageShell";
import AccountCard from "./AccountCard";
import RunStats from "./RunStats";

export default function ProfileClient() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  return (
    <PageShell title="Your profile">
      {isLoading ? (
        <p role="status" className="text-muted">
          Loading your profile...
        </p>
      ) : !isAuthenticated ? (
        <div className="max-w-md panel p-6">
          <p className="font-semibold text-ink">Sign in to see your profile</p>
          <Link href="/sign-in" className="btn btn-primary mt-4">
            Sign in
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <AccountCard />
          <LoadErrorBoundary what="your stats">
            <RunStats />
          </LoadErrorBoundary>
        </div>
      )}
    </PageShell>
  );
}
