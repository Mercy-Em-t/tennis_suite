import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function WatchStatusPage() {
  const [activeCount, incidentCount] = await Promise.all([
    prisma.match.count({ where: { status: "IN_PROGRESS" } }),
    prisma.match.count({ where: { status: "REQUIRES_INTERVENTION" } }),
  ]);

  const hasIncidents = incidentCount > 0;

  return (
    <div className="flex flex-col items-center justify-center w-full h-full text-center space-y-3 px-6">
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center mb-1 ${
          hasIncidents ? "bg-amber-500/20" : "bg-green-500/20"
        }`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={hasIncidents ? "#f59e0b" : "#22c55e"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {hasIncidents ? (
            <>
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </>
          ) : (
            <>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </>
          )}
        </svg>
      </div>
      
      <h2 className="text-lg font-bold">{hasIncidents ? "Attention Needed" : "All Systems Go"}</h2>
      <p className="text-xs text-neutral-400">
        {activeCount} {activeCount === 1 ? "match" : "matches"} active<br/>
        {hasIncidents
          ? `${incidentCount} incident${incidentCount === 1 ? "" : "s"} flagged`
          : "No incidents reported"}
      </p>

      <Link
        href="/watch"
        className="mt-4 w-full bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 rounded-full py-2 px-4 text-xs font-semibold transition-colors"
      >
        Back
      </Link>
    </div>
  );
}
