import { network } from "hardhat";

async function main(): Promise<void> {
	const { ethers } = await network.connect();

	const carbonCreditFactory = await ethers.getContractFactory("CarbonCredit");
	const carbonCredit = await carbonCreditFactory.deploy();

	await carbonCredit.waitForDeployment();

	const deployedAddress = await carbonCredit.getAddress();
	console.log(`CarbonCredit deployed to: ${deployedAddress}`);
}

main().catch((error) => {
	console.error("Deployment failed:", error);
	process.exitCode = 1;
});
