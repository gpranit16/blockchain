import { motion } from "framer-motion";
import { Wallet, Leaf, Gauge } from "lucide-react";
import { AnimatedNumber } from "../components/animated-number";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import type { ImpactMetrics } from "../lib/types";
import { formatCredits, formatNumber, shortenAddress } from "../lib/utils";

interface LandingPageProps {
  metrics: ImpactMetrics;
  connectedAddress: string;
  ethBalance: string;
  creditBalance: number;
  chainId: number | null;
  busy: boolean;
  onConnectWallet: () => Promise<void>;
}

export function LandingPage({
  metrics,
  connectedAddress,
  ethBalance,
  creditBalance,
  chainId,
  busy,
  onConnectWallet,
}: Readonly<LandingPageProps>) {
  const chainLabel = chainId === 11155111 ? "Sepolia" : chainId ? `Chain ${chainId}` : "Disconnected";

  return (
    <div className="space-y-8">
      <motion.section
        className="relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-emerald-500/20 via-cyan-500/10 to-blue-500/20 p-8"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-emerald-400/30 blur-3xl" />
        <div className="absolute -bottom-16 left-4 h-52 w-52 rounded-full bg-cyan-400/20 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-6">
            <Badge variant="blue" className="w-fit">Tokenizing Sustainability</Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 md:text-5xl">
              Premium Decentralized Carbon Credit Marketplace
            </h1>
            <p className="max-w-xl text-base text-zinc-300 md:text-lg">
              A full lifecycle carbon economy where farmers generate verified impact and companies retire
              on-chain credits to offset emissions with transparent proof.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button onClick={() => void onConnectWallet()} disabled={busy} size="lg">
                <Wallet className="h-4 w-4" />
                {connectedAddress ? "Wallet Connected" : "Connect Wallet"}
              </Button>
              <Badge variant="muted">Network: {chainLabel}</Badge>
            </div>
          </div>

          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Wallet</span>
                <span className="font-mono text-zinc-100">{connectedAddress ? shortenAddress(connectedAddress) : "Not connected"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">ETH Balance</span>
                <span className="font-semibold text-zinc-100">{connectedAddress ? `${ethBalance} ETH` : "-"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Credit Balance</span>
                <span className="font-semibold text-emerald-200">{formatCredits(creditBalance)} CC</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.section>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-zinc-400">
              <Leaf className="h-4 w-4 text-emerald-300" />
              Total Credits Issued
            </div>
            <p className="text-3xl font-semibold text-zinc-50">
              <AnimatedNumber value={metrics.totalIssued} formatter={(value) => formatCredits(value)} />
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-zinc-400">
              <Gauge className="h-4 w-4 text-cyan-300" />
              Total Credits Retired
            </div>
            <p className="text-3xl font-semibold text-zinc-50">
              <AnimatedNumber value={metrics.totalRetired} formatter={(value) => formatCredits(value)} />
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-zinc-400">
              <Leaf className="h-4 w-4 text-emerald-300" />
              CO₂ Offset (Tonnes)
            </div>
            <p className="text-3xl font-semibold text-zinc-50">
              <AnimatedNumber value={metrics.co2OffsetTonnes} formatter={(value) => formatNumber(value, 3)} />
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
