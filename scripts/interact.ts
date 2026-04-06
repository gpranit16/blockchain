import { network } from "hardhat";

const CARBON_CREDIT_ADDRESS = "0x37bd2B5C73144d86B201979349fAA0A5d271B263";

async function main(): Promise<void> {
	const { ethers } = await network.connect("sepolia");

	const [signer] = await ethers.getSigners();
	console.log(`Using signer: ${signer.address}`);

	const carbonCredit = await ethers.getContractAt(
		"CarbonCredit",
		CARBON_CREDIT_ADDRESS,
		signer
	);

	console.log(`Connected to CarbonCredit at: ${CARBON_CREDIT_ADDRESS}`);

	const registerTx = await carbonCredit.registerActivity("Planted 10 trees");
	console.log(`registerActivity tx: ${registerTx.hash}`);
	await registerTx.wait();
	console.log("Activity registered");

	const verifyTx = await carbonCredit.verifyActivity(1, 100);
	console.log(`verifyActivity tx: ${verifyTx.hash}`);
	await verifyTx.wait();
	console.log("Activity verified and credits minted");

	const balance = await carbonCredit.myBalance();
	console.log(`My carbon credit balance: ${balance.toString()}`);
}

main().catch((error) => {
	console.error("Interaction failed:", error);
	process.exitCode = 1;
});
