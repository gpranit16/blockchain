import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Leaf } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { useCarbonCredit } from "./hooks/useCarbonCredit";
import { shortenAddress } from "./lib/utils";
import { AdminPanel } from "./pages/admin-panel";
import { CompanyDashboard } from "./pages/company-dashboard";
import { FarmerDashboard } from "./pages/farmer-dashboard";
import { ImpactDashboard } from "./pages/impact-dashboard";
import { LandingPage } from "./pages/landing-page";
import { MarketplacePage } from "./pages/marketplace-page";

const sections = [
  { id: "landing", label: "Landing" },
  { id: "farmer", label: "Farmer" },
  { id: "admin", label: "Admin" },
  { id: "marketplace", label: "Marketplace" },
  { id: "company", label: "Company" },
  { id: "impact", label: "Impact" },
] as const;

type SectionId = (typeof sections)[number]["id"];

function App() {
  const [activeSection, setActiveSection] = useState<SectionId>("landing");

  const {
    connectedAddress,
    ethBalance,
    creditBalance,
    marketplaceAddress,
    isOwner,
    chainId,
    lastTxHash,
    busy,
    error,
    activities,
    listings,
    metrics,
    recentTransactions,
    connectWallet,
    refreshData,
    registerActivity,
    verifyActivity,
    createListing,
    buyListing,
    cancelListing,
    retireCredits,
  } = useCarbonCredit();

  const pendingCount = useMemo(() => activities.filter((activity) => !activity.verified).length, [activities]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_12%_12%,rgba(16,185,129,0.22),transparent_38%),radial-gradient(circle_at_88%_10%,rgba(59,130,246,0.24),transparent_35%),linear-gradient(160deg,#070b12_0%,#0a101b_48%,#06080f_100%)] text-zinc-200">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-900 shadow-[0_0_24px_rgba(16,185,129,0.55)]">
                <Leaf className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-zinc-400">Premium Web3 Climate Stack</p>
                <h1 className="text-xl font-semibold text-zinc-50">CarbonCredit Marketplace</h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isOwner ? "default" : "muted"}>{isOwner ? "Owner Wallet" : "User Wallet"}</Badge>
              <Badge variant="blue">Pending: {pendingCount}</Badge>
              {connectedAddress ? (
                <Badge variant="muted">{shortenAddress(connectedAddress)}</Badge>
              ) : (
                <Badge variant="muted">Wallet not connected</Badge>
              )}
              <Button variant="secondary" onClick={() => void refreshData()} disabled={busy}>
                Refresh
              </Button>
            </div>
          </div>
        </motion.header>

        {error ? (
          <p className="mb-4 rounded-xl border border-rose-300/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>
        ) : null}

        {lastTxHash ? (
          <a
            href={`https://sepolia.etherscan.io/tx/${lastTxHash}`}
            target="_blank"
            rel="noreferrer"
            className="mb-4 inline-flex rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-100 hover:underline"
          >
            Latest Tx: {lastTxHash.slice(0, 12)}... (view on Etherscan)
          </a>
        ) : null}

        <Tabs value={activeSection} onValueChange={(value) => setActiveSection(value as SectionId)}>
          <TabsList>
            {sections.map((section) => (
              <TabsTrigger key={section.id} value={section.id}>
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="landing">
            <LandingPage
              metrics={metrics}
              connectedAddress={connectedAddress}
              ethBalance={ethBalance}
              creditBalance={creditBalance}
              chainId={chainId}
              busy={busy}
              onConnectWallet={connectWallet}
            />
          </TabsContent>

          <TabsContent value="farmer">
            <FarmerDashboard
              connectedAddress={connectedAddress}
              activities={activities}
              busy={busy}
              isOwner={isOwner}
              onRegisterActivity={registerActivity}
              onVerifyActivity={verifyActivity}
            />
          </TabsContent>

          <TabsContent value="admin">
            <AdminPanel
              isOwner={isOwner}
              activities={activities}
              busy={busy}
              onVerifyActivity={verifyActivity}
            />
          </TabsContent>

          <TabsContent value="marketplace">
            <MarketplacePage
              listings={listings}
              connectedAddress={connectedAddress}
              creditBalance={creditBalance}
              marketplaceAddress={marketplaceAddress}
              busy={busy}
              onCreateListing={createListing}
              onBuyListing={buyListing}
              onCancelListing={cancelListing}
            />
          </TabsContent>

          <TabsContent value="company">
            <CompanyDashboard
              connectedAddress={connectedAddress}
              creditBalance={creditBalance}
              busy={busy}
              recentTransactions={recentTransactions}
              onRetireCredits={retireCredits}
            />
          </TabsContent>

          <TabsContent value="impact">
            <ImpactDashboard metrics={metrics} recentTransactions={recentTransactions} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default App;
