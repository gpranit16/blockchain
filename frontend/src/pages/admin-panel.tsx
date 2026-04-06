import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { ActivityRecord } from "../lib/types";
import { formatCredits, shortenAddress } from "../lib/utils";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

interface AdminPanelProps {
  isOwner: boolean;
  activities: ActivityRecord[];
  busy: boolean;
  onVerifyActivity: (activityId: number, creditsToMint: number) => Promise<{ txHash: string }>;
}

export function AdminPanel({ isOwner, activities, busy, onVerifyActivity }: Readonly<AdminPanelProps>) {
  const [creditsById, setCreditsById] = useState<Record<number, string>>({});
  const [status, setStatus] = useState("");

  const pendingActivities = useMemo(
    () => activities.filter((activity) => !activity.verified).sort((a, b) => a.id - b.id),
    [activities]
  );

  const handleApprove = async (activity: ActivityRecord) => {
    if (!isOwner) {
      setStatus("Only contract owner can approve activities.");
      return;
    }

    const entered = Number(creditsById[activity.id] ?? "0");
    const credits = Number.isFinite(entered) && entered > 0 ? entered : 50;

    try {
      setStatus(`Verifying activity #${activity.id}...`);
      const tx = await onVerifyActivity(activity.id, credits);
      setStatus(`Activity #${activity.id} verified. Tx: ${tx.txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Verification failed");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-cyan-300" /> Admin Verification Panel
        </CardTitle>
        <CardDescription>
          Review pending submissions and mint carbon credits on approval.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isOwner ? (
          <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
            Connected wallet is not the contract owner. Verification actions are disabled.
          </p>
        ) : null}

        <div className="space-y-3">
          {pendingActivities.length === 0 ? (
            <p className="text-sm text-zinc-500">No pending activities. Everything is verified. 🌱</p>
          ) : (
            pendingActivities.map((activity) => (
              <div key={activity.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-zinc-100">
                      #{activity.id} · {activity.description}
                    </p>
                    <p className="text-xs text-zinc-400">Owner: {shortenAddress(activity.user)}</p>
                  </div>
                  <Badge variant="muted">Pending</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    className="max-w-44"
                    type="number"
                    min={1}
                    placeholder="Credits"
                    value={creditsById[activity.id] ?? ""}
                    onChange={(event) =>
                      setCreditsById((current) => ({
                        ...current,
                        [activity.id]: event.target.value,
                      }))
                    }
                  />
                  <Button disabled={!isOwner || busy} onClick={() => void handleApprove(activity)}>
                    Approve & Mint
                  </Button>
                  <p className="text-xs text-zinc-400">Default if empty: {formatCredits(50)} credits</p>
                </div>
              </div>
            ))
          )}
        </div>

        {status ? <p className="rounded-xl bg-zinc-900/70 px-3 py-2 text-sm text-zinc-200">{status}</p> : null}
      </CardContent>
    </Card>
  );
}
