import { BarChart3 } from "lucide-react";
import { AnimatedNumber } from "../components/animated-number";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import type { ImpactMetrics, RecentTransaction } from "../lib/types";
import { formatCredits, formatNumber, shortenAddress } from "../lib/utils";

interface ImpactDashboardProps {
  metrics: ImpactMetrics;
  recentTransactions: RecentTransaction[];
}

export function ImpactDashboard({ metrics, recentTransactions }: Readonly<ImpactDashboardProps>) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-300" /> Impact Dashboard
          </CardTitle>
          <CardDescription>
            Live on-chain visibility into credit issuance, transfer and retirement impact.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs text-zinc-400">Total Issued</p>
              <p className="text-2xl font-semibold text-zinc-50">
                <AnimatedNumber value={metrics.totalIssued} formatter={(value) => formatCredits(value)} />
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs text-zinc-400">Total Retired</p>
              <p className="text-2xl font-semibold text-zinc-50">
                <AnimatedNumber value={metrics.totalRetired} formatter={(value) => formatCredits(value)} />
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs text-zinc-400">Active Credits</p>
              <p className="text-2xl font-semibold text-zinc-50">
                <AnimatedNumber value={metrics.activeCredits} formatter={(value) => formatCredits(value)} />
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs text-zinc-400">CO₂ Offset (tonnes)</p>
              <p className="text-2xl font-semibold text-zinc-50">
                <AnimatedNumber value={metrics.co2OffsetTonnes} formatter={(value) => formatNumber(value, 3)} />
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Latest lifecycle movements across registration, verification, transfer and retirement.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-[420px] space-y-2 overflow-auto pr-2">
            {recentTransactions.length === 0 ? (
              <p className="text-sm text-zinc-500">No transactions found yet.</p>
            ) : (
              recentTransactions.map((tx) => (
                <div
                  key={`${tx.txHash}-${tx.type}-${tx.activityId ?? 0}`}
                  className="rounded-xl border border-white/10 bg-black/20 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Badge variant={tx.type === "VERIFY" || tx.type === "RETIRE" ? "default" : "blue"}>{tx.type}</Badge>
                    {tx.activityId ? <span className="text-xs text-zinc-500">Activity #{tx.activityId}</span> : null}
                  </div>
                  <p className="text-sm text-zinc-200">Actor: {shortenAddress(tx.actor)}</p>
                  {typeof tx.amount === "number" ? (
                    <p className="text-sm text-zinc-300">Amount: {formatCredits(tx.amount)} credits</p>
                  ) : null}
                  <a
                    className="text-xs text-cyan-300 hover:underline"
                    href={`https://sepolia.etherscan.io/tx/${tx.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tx.txHash.slice(0, 12)}... → Etherscan
                  </a>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
