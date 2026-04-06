import { formatEther } from "ethers";
import { useMemo, useState } from "react";
import { Store } from "lucide-react";
import type { MarketplaceListing } from "../lib/types";
import { formatCredits, shortenAddress } from "../lib/utils";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";

interface MarketplacePageProps {
  listings: MarketplaceListing[];
  connectedAddress: string;
  creditBalance: number;
  marketplaceAddress: string;
  busy: boolean;
  onCreateListing: (
    amount: number,
    pricePerCreditEth: string,
    description: string
  ) => Promise<{ txHash: string }>;
  onBuyListing: (listingId: number, amount: number, pricePerCreditWei: string) => Promise<{ txHash: string }>;
  onCancelListing: (listingId: number) => Promise<{ txHash: string }>;
}

export function MarketplacePage({
  listings,
  connectedAddress,
  creditBalance,
  marketplaceAddress,
  busy,
  onCreateListing,
  onBuyListing,
  onCancelListing,
}: Readonly<MarketplacePageProps>) {
  const [listAmount, setListAmount] = useState("50");
  const [listPricePerCredit, setListPricePerCredit] = useState("0.00001");
  const [listDescription, setListDescription] = useState("Verified sustainability credits");
  const [buyAmountByListing, setBuyAmountByListing] = useState<Record<number, string>>({});
  const [status, setStatus] = useState("");

  const hasMarketplace = Boolean(marketplaceAddress);

  const activeListings = useMemo(
    () => listings.filter((listing) => listing.active && listing.amountAvailable > 0),
    [listings]
  );

  const handleCreateListing = async () => {
    if (!hasMarketplace) {
      setStatus("Marketplace contract is not configured. Set VITE_MARKETPLACE_ADDRESS in frontend/.env.");
      return;
    }

    const amount = Number(listAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setStatus("Enter a valid listing amount.");
      return;
    }

    try {
      setStatus("Creating listing (approve + escrow)...");
      const tx = await onCreateListing(amount, listPricePerCredit, listDescription);
      setStatus(`Listing created. Tx: ${tx.txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Listing failed");
    }
  };

  const handleBuy = async (listing: MarketplaceListing) => {
    if (!hasMarketplace) {
      setStatus("Marketplace contract is not configured.");
      return;
    }

    const amountInput = buyAmountByListing[listing.id] ?? "1";
    const amount = Number(amountInput);
    if (!Number.isFinite(amount) || amount <= 0) {
      setStatus("Enter a valid buy amount.");
      return;
    }

    if (amount > listing.amountAvailable) {
      setStatus(`Listing has only ${listing.amountAvailable} credits available.`);
      return;
    }

    try {
      const totalWei = BigInt(listing.pricePerCreditWei) * BigInt(amount);
      setStatus(
        `Buying ${amount} credits from listing #${listing.id} for ${formatEther(totalWei)} ETH...`
      );
      const tx = await onBuyListing(listing.id, amount, listing.pricePerCreditWei);
      setStatus(`Purchase completed. Tx: ${tx.txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Purchase failed");
    }
  };

  const handleCancel = async (listingId: number) => {
    try {
      setStatus(`Cancelling listing #${listingId}...`);
      const tx = await onCancelListing(listingId);
      setStatus(`Listing cancelled. Tx: ${tx.txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Cancel failed");
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-emerald-300" /> Marketplace
          </CardTitle>
          <CardDescription>
            List carbon credits and let companies buy them with ETH on Sepolia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!hasMarketplace ? (
            <p className="rounded-xl border border-amber-300/25 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
              Marketplace contract not configured. Deploy `CarbonCreditMarketplace` and set `VITE_MARKETPLACE_ADDRESS`.
            </p>
          ) : null}

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label htmlFor="list-amount" className="mb-1 block text-sm text-zinc-400">
                Credits to List
              </label>
              <Input
                id="list-amount"
                type="number"
                min={1}
                value={listAmount}
                onChange={(event) => setListAmount(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="list-price" className="mb-1 block text-sm text-zinc-400">
                Price per Credit (ETH)
              </label>
              <Input
                id="list-price"
                type="text"
                value={listPricePerCredit}
                onChange={(event) => setListPricePerCredit(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="list-description" className="mb-1 block text-sm text-zinc-400">
                Listing Description
              </label>
              <Input
                id="list-description"
                type="text"
                value={listDescription}
                onChange={(event) => setListDescription(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={busy || !connectedAddress || !hasMarketplace} onClick={() => void handleCreateListing()}>
              List Credits for Sale
            </Button>
            <p className="text-xs text-zinc-500">
              Your balance: {formatCredits(creditBalance)} CC. Listing uses approval + escrow transfer to marketplace contract.
            </p>
          </div>

          {!connectedAddress ? (
            <p className="text-sm text-zinc-500">Connect wallet to create or buy listings.</p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {activeListings.length === 0 ? (
          <p className="text-sm text-zinc-500">No active listings yet. Create one from farmer wallet.</p>
        ) : (
          activeListings.map((listing) => (
            <Card key={listing.id} className="h-full">
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge>Verified</Badge>
                  <span className="text-xs text-zinc-500">Listing #{listing.id}</span>
                </div>

                <p className="text-sm text-zinc-100">{listing.description || "Carbon credit listing"}</p>

                <div className="space-y-1 text-xs text-zinc-400">
                  <p>Seller: {shortenAddress(listing.seller)}</p>
                  <p>
                    Available: <span className="font-semibold text-emerald-200">{formatCredits(listing.amountAvailable)} CC</span>
                  </p>
                  <p>Price/Credit: {formatEther(BigInt(listing.pricePerCreditWei))} ETH</p>
                </div>

                <Input
                  type="number"
                  min={1}
                  max={listing.amountAvailable}
                  value={buyAmountByListing[listing.id] ?? "1"}
                  onChange={(event) =>
                    setBuyAmountByListing((current) => ({
                      ...current,
                      [listing.id]: event.target.value,
                    }))
                  }
                />

                <Button
                  className="w-full"
                  disabled={busy || !connectedAddress || !hasMarketplace}
                  onClick={() => void handleBuy(listing)}
                >
                  Buy with ETH
                </Button>

                {connectedAddress && connectedAddress.toLowerCase() === listing.seller.toLowerCase() ? (
                  <Button
                    className="w-full"
                    variant="secondary"
                    disabled={busy || !hasMarketplace}
                    onClick={() => void handleCancel(listing.id)}
                  >
                    Cancel Listing
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {status ? <p className="rounded-xl bg-zinc-900/70 px-3 py-2 text-sm text-zinc-200">{status}</p> : null}
    </div>
  );
}
