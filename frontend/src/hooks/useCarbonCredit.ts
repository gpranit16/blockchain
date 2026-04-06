import {
  BrowserProvider,
  Contract,
  type Log,
  formatEther,
  getAddress,
  parseEther,
} from "ethers";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CARBON_CREDIT_ABI,
  CONTRACT_ADDRESS,
  DEPLOY_BLOCK,
  MARKETPLACE_ABI,
  MARKETPLACE_ADDRESS,
  carbonCreditInterface,
  getReadOnlyProvider,
} from "../lib/contract";
import { creditToCo2Tonnes } from "../lib/utils";
import type {
  ActivityRecord,
  ImpactMetrics,
  MarketplaceListing,
  RecentTransaction,
} from "../lib/types";

function getTopicHash(eventName: string): string {
  const fragment = carbonCreditInterface.getEvent(eventName);
  if (!fragment) {
    throw new Error(`Missing ABI event: ${eventName}`);
  }
  return fragment.topicHash;
}

const ACTIVITY_REGISTERED_TOPIC = getTopicHash("ActivityRegistered");
const ACTIVITY_VERIFIED_TOPIC = getTopicHash("ActivityVerified");
const CREDITS_TRANSFERRED_TOPIC = getTopicHash("CreditsTransferred");
const CREDITS_RETIRED_TOPIC = getTopicHash("CreditsRetired");
const SEPOLIA_CHAIN_ID = 11155111;

interface TxResult {
  txHash: string;
  activityId?: number;
}

export interface UseCarbonCreditResult {
  connectedAddress: string;
  ethBalance: string;
  creditBalance: number;
  marketplaceAddress: string;
  isOwner: boolean;
  chainId: number | null;
  lastTxHash: string;
  busy: boolean;
  error: string;
  activities: ActivityRecord[];
  listings: MarketplaceListing[];
  metrics: ImpactMetrics;
  recentTransactions: RecentTransaction[];
  connectWallet: () => Promise<void>;
  refreshData: () => Promise<void>;
  registerActivity: (description: string) => Promise<TxResult>;
  verifyActivity: (activityId: number, creditsToMint: number) => Promise<TxResult>;
  transferCredits: (to: string, amount: number) => Promise<TxResult>;
  createListing: (amount: number, pricePerCreditEth: string, description: string) => Promise<TxResult>;
  buyListing: (listingId: number, amount: number, pricePerCreditWei: string) => Promise<TxResult>;
  cancelListing: (listingId: number) => Promise<TxResult>;
  retireCredits: (amount: number) => Promise<TxResult>;
}

const EMPTY_METRICS: ImpactMetrics = {
  totalIssued: 0,
  totalRetired: 0,
  activeCredits: 0,
  co2OffsetTonnes: 0,
};

function toSafeNumber(value: bigint): number {
  return Number(value > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : value);
}

export function useCarbonCredit(): UseCarbonCreditResult {
  const readOnlyProvider = useMemo(() => getReadOnlyProvider(), []);

  const [browserProvider, setBrowserProvider] = useState<BrowserProvider | null>(null);
  const [connectedAddress, setConnectedAddress] = useState<string>("");
  const [contractOwner, setContractOwner] = useState<string>("");
  const [ethBalance, setEthBalance] = useState<string>("0");
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [chainId, setChainId] = useState<number | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [metrics, setMetrics] = useState<ImpactMetrics>(EMPTY_METRICS);
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);

  const marketplaceAddress =
    MARKETPLACE_ADDRESS && MARKETPLACE_ADDRESS !== "0x0000000000000000000000000000000000000000"
      ? MARKETPLACE_ADDRESS
      : "";

  const activeProvider = browserProvider ?? readOnlyProvider;

  const isOwner =
    !!connectedAddress &&
    !!contractOwner &&
    connectedAddress.toLowerCase() === contractOwner.toLowerCase();

  const readContract = useMemo(() => {
    if (!activeProvider) return null;
    return new Contract(CONTRACT_ADDRESS, CARBON_CREDIT_ABI, activeProvider);
  }, [activeProvider]);

  const readMarketplaceContract = useMemo(() => {
    if (!activeProvider || !marketplaceAddress) return null;
    return new Contract(marketplaceAddress, MARKETPLACE_ABI, activeProvider);
  }, [activeProvider, marketplaceAddress]);

  const refreshWalletData = useCallback(async () => {
    if (!connectedAddress || !activeProvider || !readContract) {
      setCreditBalance(0);
      setEthBalance("0");
      return;
    }

    const [eth, credits] = await Promise.all([
      activeProvider.getBalance(connectedAddress),
      readContract.balanceOf(connectedAddress) as Promise<bigint>,
    ]);

    setEthBalance(Number(formatEther(eth)).toFixed(4));
    setCreditBalance(toSafeNumber(credits));
  }, [activeProvider, connectedAddress, readContract]);

  const refreshChainData = useCallback(async () => {
    if (!activeProvider || !readContract) return;

    const [ownerAddress, registerLogs, verifyLogs, transferLogs, retireLogs] =
      await Promise.all([
        readContract.owner() as Promise<string>,
        activeProvider.getLogs({
          address: CONTRACT_ADDRESS,
          fromBlock: DEPLOY_BLOCK,
          toBlock: "latest",
          topics: [ACTIVITY_REGISTERED_TOPIC],
        }),
        activeProvider.getLogs({
          address: CONTRACT_ADDRESS,
          fromBlock: DEPLOY_BLOCK,
          toBlock: "latest",
          topics: [ACTIVITY_VERIFIED_TOPIC],
        }),
        activeProvider.getLogs({
          address: CONTRACT_ADDRESS,
          fromBlock: DEPLOY_BLOCK,
          toBlock: "latest",
          topics: [CREDITS_TRANSFERRED_TOPIC],
        }),
        activeProvider.getLogs({
          address: CONTRACT_ADDRESS,
          fromBlock: DEPLOY_BLOCK,
          toBlock: "latest",
          topics: [CREDITS_RETIRED_TOPIC],
        }),
      ]);

    setContractOwner(ownerAddress);

    const blockNumbers = new Set<number>();
    [...registerLogs, ...verifyLogs, ...transferLogs, ...retireLogs].forEach((log) => {
      blockNumbers.add(log.blockNumber);
    });

    const blockPairs = await Promise.all(
      [...blockNumbers].map(async (blockNumber) => {
        const block = await activeProvider.getBlock(blockNumber);
        return [blockNumber, block?.timestamp] as const;
      })
    );
    const timestampByBlock = new Map<number, number | undefined>(blockPairs);

    const activityMap = new Map<number, ActivityRecord>();
    const txList: RecentTransaction[] = [];

    for (const log of registerLogs) {
      const parsed = carbonCreditInterface.parseLog(log);
      if (!parsed) continue;

      const id = Number(parsed.args.id);
      const user = String(parsed.args.user);
      const description = String(parsed.args.description);

      activityMap.set(id, {
        id,
        user,
        description,
        verified: false,
        credits: 0,
        registerTxHash: log.transactionHash,
      });

      txList.push({
        type: "REGISTER",
        txHash: log.transactionHash,
        actor: user,
        activityId: id,
        timestamp: timestampByBlock.get(log.blockNumber),
      });
    }

    let totalIssued = 0;
    for (const log of verifyLogs) {
      const parsed = carbonCreditInterface.parseLog(log);
      if (!parsed) continue;

      const id = Number(parsed.args.id);
      const user = String(parsed.args.user);
      const credits = Number(parsed.args.creditsMinted);
      totalIssued += credits;

      const existing = activityMap.get(id);
      if (existing) {
        existing.verified = true;
        existing.credits = credits;
        existing.verifyTxHash = log.transactionHash;
      } else {
        activityMap.set(id, {
          id,
          user,
          description: `Activity #${id}`,
          verified: true,
          credits,
          registerTxHash: "",
          verifyTxHash: log.transactionHash,
        });
      }

      txList.push({
        type: "VERIFY",
        txHash: log.transactionHash,
        actor: user,
        activityId: id,
        amount: credits,
        timestamp: timestampByBlock.get(log.blockNumber),
      });
    }

    for (const log of transferLogs) {
      const parsed = carbonCreditInterface.parseLog(log);
      if (!parsed) continue;

      const fromAddress = String(parsed.args.from);
      const toAddress = String(parsed.args.to);

      txList.push({
        type: "TRANSFER",
        txHash: log.transactionHash,
        actor: fromAddress,
        from: fromAddress,
        to: toAddress,
        amount: Number(parsed.args.amount),
        timestamp: timestampByBlock.get(log.blockNumber),
      });
    }

    let totalRetired = 0;
    for (const log of retireLogs) {
      const parsed = carbonCreditInterface.parseLog(log);
      if (!parsed) continue;

      const retiredAmount = Number(parsed.args.amount);
      totalRetired += retiredAmount;

      txList.push({
        type: "RETIRE",
        txHash: log.transactionHash,
        actor: String(parsed.args.user),
        amount: retiredAmount,
        timestamp: timestampByBlock.get(log.blockNumber),
      });
    }

    setActivities([...activityMap.values()].sort((a, b) => b.id - a.id));
    setMetrics({
      totalIssued,
      totalRetired,
      activeCredits: Math.max(totalIssued - totalRetired, 0),
      co2OffsetTonnes: creditToCo2Tonnes(totalRetired),
    });
    setRecentTransactions(
      txList
        .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0))
        .slice(0, 20)
    );

    if (!readMarketplaceContract) {
      setListings([]);
      return;
    }

    const totalListingsRaw = (await readMarketplaceContract.totalListings()) as bigint;
    const totalListings = Number(totalListingsRaw);
    if (totalListings <= 0) {
      setListings([]);
      return;
    }

    const listingRows = await Promise.all(
      Array.from({ length: totalListings }, (_, index) => readMarketplaceContract.listings(index + 1))
    );

    const parsedListings: MarketplaceListing[] = listingRows
      .map((row) => {
        const id = Number((row.id ?? row[0]) as bigint | number);
        const seller = String((row.seller ?? row[1]) as string);
        const amountAvailable = Number((row.amountAvailable ?? row[2]) as bigint | number);
        const pricePerCreditWei = ((row.pricePerCreditWei ?? row[3]) as bigint).toString();
        const description = String((row.description ?? row[4]) as string);
        const active = Boolean((row.active ?? row[5]) as boolean);

        return {
          id,
          seller,
          amountAvailable,
          pricePerCreditWei,
          description,
          active,
        };
      })
      .filter((listing) => listing.active && listing.amountAvailable > 0)
      .sort((a, b) => b.id - a.id);

    setListings(parsedListings);
  }, [activeProvider, readContract, readMarketplaceContract]);

  const refreshData = useCallback(async () => {
    setError("");
    try {
      await Promise.all([refreshChainData(), refreshWalletData()]);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : "Failed to refresh data");
    }
  }, [refreshChainData, refreshWalletData]);

  const ensureWritableContract = useCallback(async (): Promise<Contract> => {
    if (!browserProvider || !connectedAddress) {
      throw new Error("Connect MetaMask wallet first");
    }

    const signer = await browserProvider.getSigner();
    return new Contract(CONTRACT_ADDRESS, CARBON_CREDIT_ABI, signer);
  }, [browserProvider, connectedAddress]);

  const ensureWritableMarketplaceContract = useCallback(async (): Promise<Contract> => {
    if (!marketplaceAddress) {
      throw new Error("Marketplace contract address is not configured. Set VITE_MARKETPLACE_ADDRESS.");
    }

    if (!browserProvider || !connectedAddress) {
      throw new Error("Connect MetaMask wallet first");
    }

    const signer = await browserProvider.getSigner();
    return new Contract(marketplaceAddress, MARKETPLACE_ABI, signer);
  }, [browserProvider, connectedAddress, marketplaceAddress]);

  const getActivityIdFromReceipt = (logs: readonly Log[]): number | undefined => {
    for (const log of logs) {
      try {
        const parsed = carbonCreditInterface.parseLog(log);
        if (parsed?.name === "ActivityRegistered") {
          return Number(parsed.args.id);
        }
      } catch {
        // Ignore logs that do not belong to this contract interface.
      }
    }

    return undefined;
  };

  const registerActivity = useCallback(
    async (description: string): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        const contract = await ensureWritableContract();
        const tx = await contract.registerActivity(description);
        setLastTxHash(tx.hash);
        const receipt = await tx.wait();
        const activityId = receipt ? getActivityIdFromReceipt(receipt.logs) : undefined;
        await refreshData();
        return { txHash: tx.hash, activityId };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "registerActivity failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableContract, refreshData]
  );

  const verifyActivity = useCallback(
    async (activityId: number, creditsToMint: number): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        const contract = await ensureWritableContract();
        const tx = await contract.verifyActivity(activityId, creditsToMint);
        setLastTxHash(tx.hash);
        await tx.wait();
        await refreshData();
        return { txHash: tx.hash, activityId };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "verifyActivity failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableContract, refreshData]
  );

  const transferCredits = useCallback(
    async (to: string, amount: number): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        const contract = await ensureWritableContract();
        const validatedAddress = getAddress(to);
        const tx = await contract.transferCredits(validatedAddress, amount);
        setLastTxHash(tx.hash);
        await tx.wait();
        await refreshData();
        return { txHash: tx.hash };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "transferCredits failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableContract, refreshData]
  );

  const retireCredits = useCallback(
    async (amount: number): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        const contract = await ensureWritableContract();
        const tx = await contract.retireCredits(amount);
        setLastTxHash(tx.hash);
        await tx.wait();
        await refreshData();
        return { txHash: tx.hash };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "retireCredits failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableContract, refreshData]
  );

  const createListing = useCallback(
    async (amount: number, pricePerCreditEth: string, description: string): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Listing amount must be greater than zero");
        }

        const cleanedPrice = pricePerCreditEth.trim();
        if (!cleanedPrice) {
          throw new Error("Price per credit is required");
        }

        const pricePerCreditWei = parseEther(cleanedPrice);

        const carbonContract = await ensureWritableContract();
        const marketplaceContract = await ensureWritableMarketplaceContract();

        const approveTx = await carbonContract.approve(marketplaceAddress, amount);
        setLastTxHash(approveTx.hash);
        await approveTx.wait();

        const listingTx = await marketplaceContract.createListing(
          amount,
          pricePerCreditWei,
          description.trim()
        );
        setLastTxHash(listingTx.hash);
        await listingTx.wait();

        await refreshData();
        return { txHash: listingTx.hash };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "createListing failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableContract, ensureWritableMarketplaceContract, marketplaceAddress, refreshData]
  );

  const buyListing = useCallback(
    async (listingId: number, amount: number, pricePerCreditWei: string): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Buy amount must be greater than zero");
        }

        const priceWeiBigInt = BigInt(pricePerCreditWei);
        const totalCostWei = priceWeiBigInt * BigInt(amount);

        const marketplaceContract = await ensureWritableMarketplaceContract();
        const tx = await marketplaceContract.buyCredits(listingId, amount, {
          value: totalCostWei,
        });
        setLastTxHash(tx.hash);
        await tx.wait();

        await refreshData();
        return { txHash: tx.hash };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "buyListing failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableMarketplaceContract, refreshData]
  );

  const cancelListing = useCallback(
    async (listingId: number): Promise<TxResult> => {
      setBusy(true);
      setError("");
      try {
        const marketplaceContract = await ensureWritableMarketplaceContract();
        const tx = await marketplaceContract.cancelListing(listingId);
        setLastTxHash(tx.hash);
        await tx.wait();

        await refreshData();
        return { txHash: tx.hash };
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : "cancelListing failed";
        setError(message);
        throw new Error(message);
      } finally {
        setBusy(false);
      }
    },
    [ensureWritableMarketplaceContract, refreshData]
  );

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask not found. Install MetaMask extension to continue.");
      return;
    }

    setError("");
    setBusy(true);

    try {
      const provider = new BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const network = await provider.getNetwork();

      setBrowserProvider(provider);
      setConnectedAddress(address);
      setChainId(Number(network.chainId));

      if (Number(network.chainId) !== SEPOLIA_CHAIN_ID) {
        setError("Connected wallet is not on Sepolia. Please switch network in MetaMask.");
      }
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : "Failed to connect wallet");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!window.ethereum?.on || !window.ethereum?.removeListener) return;

    const handleAccountsChanged = (accounts: unknown) => {
      if (Array.isArray(accounts) && accounts[0] && typeof accounts[0] === "string") {
        setConnectedAddress(accounts[0]);
      } else {
        setConnectedAddress("");
        setCreditBalance(0);
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener?.("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  return {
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
    transferCredits,
    createListing,
    buyListing,
    cancelListing,
    retireCredits,
  };
}
