import { network } from "hardhat";

const DEFAULT_CARBON_CREDIT_ADDRESS = "0x37bd2B5C73144d86B201979349fAA0A5d271B263";

async function main(): Promise<void> {
	const { ethers } = await network.connect();

	const carbonCreditAddress = process.env.CARBON_CREDIT_ADDRESS ?? DEFAULT_CARBON_CREDIT_ADDRESS;
	if (!ethers.isAddress(carbonCreditAddress)) {
		throw new Error("CARBON_CREDIT_ADDRESS is invalid");
	}

	const factory = await ethers.getContractFactory("CarbonCreditMarketplace");
	const marketplace = await factory.deploy(carbonCreditAddress);
	await marketplace.waitForDeployment();

	console.log(`CarbonCreditMarketplace deployed to: ${await marketplace.getAddress()}`);
	console.log(`Connected CarbonCredit address: ${carbonCreditAddress}`);
}

main().catch((error) => {
	console.error("Marketplace deployment failed:", error);
	process.exitCode = 1;
});
