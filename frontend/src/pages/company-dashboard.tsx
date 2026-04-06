import { useMemo, useState } from "react";
import { Factory } from "lucide-react";
import type { RecentTransaction } from "../lib/types";
import { creditToCo2Tonnes, formatCredits, formatNumber } from "../lib/utils";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

interface CompanyDashboardProps {
  connectedAddress: string;
  creditBalance: number;
  busy: boolean;
  recentTransactions: RecentTransaction[];
  onRetireCredits: (amount: number) => Promise<{ txHash: string }>;
}

export function CompanyDashboard({
  connectedAddress,
  creditBalance,
  busy,
  recentTransactions,
  onRetireCredits,
}: Readonly<CompanyDashboardProps>) {
  const [retireAmount, setRetireAmount] = useState("50");
  const [status, setStatus] = useState("");

  const myRetiredCredits = useMemo(() => {
    if (!connectedAddress) return 0;

    return recentTransactions
      .filter(
        (tx) =>
          tx.type === "RETIRE" &&
          tx.actor.toLowerCase() === connectedAddress.toLowerCase() &&
          typeof tx.amount === "number"
      )
      .reduce((sum, tx) => sum + (tx.amount ?? 0), 0);
  }, [connectedAddress, recentTransactions]);

  const myCompanyTransactions = useMemo(() => {
    if (!connectedAddress) return [];

    const current = connectedAddress.toLowerCase();
    return recentTransactions
      .filter((tx) => {
        if (tx.type === "TRANSFER") {
          return tx.from?.toLowerCase() === current || tx.to?.toLowerCase() === current;
        }

        return tx.actor.toLowerCase() === current;
      })
      .slice(0, 10);
  }, [connectedAddress, recentTransactions]);

  const handleRetire = async () => {
    const parsedAmount = Number(retireAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setStatus("Enter a valid retire amount.");
      return;
    }

    try {
      setStatus("Submitting retirement transaction...");
      const tx = await onRetireCredits(parsedAmount);
      setStatus(`Credits retired successfully. Tx: ${tx.txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Retirement failed");
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-5 w-5 text-cyan-300" /> Company Dashboard
          </CardTitle>
          <CardDescription>Manage owned credits and retire them to offset emissions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl border border-cyan-300/20 bg-cyan-400/10 p-3">
            <p className="text-sm text-zinc-300">Credits Owned</p>
            <p className="text-2xl font-semibold text-cyan-200">{formatCredits(creditBalance)} CC</p>
          </div>

          <div className="rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-3">
            <p className="text-sm text-zinc-300">Credits Retired</p>
            <p className="text-2xl font-semibold text-emerald-200">{formatCredits(myRetiredCredits)} CC</p>
            <p className="text-xs text-zinc-400">
              Estimated Offset: {formatNumber(creditToCo2Tonnes(myRetiredCredits), 3)} tonnes CO₂
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="retire-amount" className="text-sm text-zinc-400">
              Retire Credits
            </label>
            <Input
              id="retire-amount"
              type="number"
              min={1}
              value={retireAmount}
              onChange={(event) => setRetireAmount(event.target.value)}
            />
            <Button onClick={() => void handleRetire()} disabled={busy || !connectedAddress}>
              Retire Credits
            </Button>
          </div>

          {status ? <p className="rounded-xl bg-zinc-900/70 px-3 py-2 text-sm text-zinc-200">{status}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Company Transactions</CardTitle>
          <CardDescription>Latest wallet-side transfer and retirement activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-[430px] space-y-2 overflow-auto pr-2">
            {myCompanyTransactions.map((tx) => (
                <div key={tx.txHash + tx.type} className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm">
                  <p className="font-medium text-zinc-100">{tx.type}</p>
                  {tx.type === "TRANSFER" ? (
                    <p className="text-zinc-400">
                      {tx.from?.toLowerCase() === connectedAddress.toLowerCase() ? "Sent" : "Received"}
                    </p>
                  ) : null}
                  {typeof tx.amount === "number" ? (
                    <p className="text-zinc-300">Amount: {formatCredits(tx.amount)} credits</p>
                  ) : null}
                  <a
                    href={`https://sepolia.etherscan.io/tx/${tx.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-cyan-300 hover:underline"
                  >
                    View Tx
                  </a>
                </div>
              ))}

            {!connectedAddress ? (
              <p className="text-sm text-zinc-500">Connect wallet to view your company transactions.</p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
