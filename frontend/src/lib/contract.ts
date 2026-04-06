import { Contract, Interface, JsonRpcProvider } from "ethers";

export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS ??
  "0x37bd2B5C73144d86B201979349fAA0A5d271B263";

export const MARKETPLACE_ADDRESS = import.meta.env.VITE_MARKETPLACE_ADDRESS ?? "";

export const DEPLOY_BLOCK = Number(import.meta.env.VITE_DEPLOY_BLOCK ?? 0);
export const MARKETPLACE_DEPLOY_BLOCK = Number(import.meta.env.VITE_MARKETPLACE_DEPLOY_BLOCK ?? DEPLOY_BLOCK);

export const SEPOLIA_RPC_URL = import.meta.env.VITE_SEPOLIA_RPC_URL ?? "";

export const CARBON_CREDIT_ABI = [
  "function owner() view returns (address)",
  "function registerActivity(string description) returns (uint256 activityId)",
  "function verifyActivity(uint256 activityId, uint256 creditsToMint)",
  "function transferCredits(address to, uint256 amount)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address activityUser, address spender) view returns (uint256)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function retireCredits(uint256 amount)",
  "function myBalance() view returns (uint256)",
  "function balanceOf(address user) view returns (uint256)",
  "function activities(uint256 activityId) view returns (uint256 id, address user, string description, bool verified)",
  "event ActivityRegistered(uint256 indexed id, address indexed user, string description)",
  "event ActivityVerified(uint256 indexed id, address indexed user, uint256 creditsMinted)",
  "event CreditsTransferred(address indexed from, address indexed to, uint256 amount)",
  "event CreditsRetired(address indexed user, uint256 amount)",
] as const;

export const MARKETPLACE_ABI = [
  "function carbonCredit() view returns (address)",
  "function totalListings() view returns (uint256)",
  "function listings(uint256 listingId) view returns (uint256 id, address seller, uint256 amountAvailable, uint256 pricePerCreditWei, string description, bool active)",
  "function createListing(uint256 amount, uint256 pricePerCreditWei, string description) returns (uint256 listingId)",
  "function buyCredits(uint256 listingId, uint256 amount) payable",
  "function cancelListing(uint256 listingId)",
  "event ListingCreated(uint256 indexed listingId, address indexed seller, uint256 amount, uint256 pricePerCreditWei, string description)",
  "event CreditsPurchased(uint256 indexed listingId, address indexed buyer, uint256 amount, uint256 totalCostWei)",
  "event ListingCancelled(uint256 indexed listingId, address indexed seller, uint256 refundedCredits)",
] as const;

export const carbonCreditInterface = new Interface(CARBON_CREDIT_ABI);
export const marketplaceInterface = new Interface(MARKETPLACE_ABI);

export function getReadOnlyProvider(): JsonRpcProvider | null {
  if (!SEPOLIA_RPC_URL) return null;
  return new JsonRpcProvider(SEPOLIA_RPC_URL);
}

export function createReadContract(provider: JsonRpcProvider): Contract {
  return new Contract(CONTRACT_ADDRESS, CARBON_CREDIT_ABI, provider);
}
