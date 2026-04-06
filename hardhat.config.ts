import { defineConfig } from "hardhat/config";
import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import * as dotenv from "dotenv";

dotenv.config({ quiet: true });

const sepoliaRpcUrl = process.env.SEPOLIA_RPC_URL ?? "";
const privateKey = process.env.PRIVATE_KEY ?? "";

const normalizedPrivateKey = privateKey
  ? privateKey.startsWith("0x")
    ? privateKey
    : `0x${privateKey}`
  : "";

if (!sepoliaRpcUrl || !normalizedPrivateKey) {
  console.warn(
    "[hardhat] Missing SEPOLIA_RPC_URL or PRIVATE_KEY. Sepolia deployment will be unavailable until both are set in .env"
  );
}

export default defineConfig({
  plugins: [hardhatEthers],

  solidity: "0.8.28",

  networks: {
    sepolia: {
      type: "http",
      url: sepoliaRpcUrl || "https://sepolia.infura.io/v3/YOUR_PROJECT_ID",
      accounts: normalizedPrivateKey ? [normalizedPrivateKey] : [],
    },
  },
});