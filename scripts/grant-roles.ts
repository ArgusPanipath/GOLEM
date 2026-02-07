import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
import { PackageRegistry__factory, AnalysisResults__factory } from "../typechain-types";

dotenv.config();

async function main() {
    const targetAddress = process.env.TEST_WALLET_ADDRESS;

    if (!targetAddress) {
        console.error("Please set TEST_WALLET_ADDRESS in your .env file.");
        process.exit(1);
    }

    // Load Deployer Wallet from Keystore
    const keystorePath = process.env.DEPLOYER_KEYSTORE;
    const password = process.env.WALLET_PASSWORD;

    if (!keystorePath || !password) {
        console.error("Missing DEPLOYER_KEYSTORE or WALLET_PASSWORD in .env");
        process.exit(1);
    }

    console.log(`Loading deployer wallet from ${keystorePath}...`);
    const json = fs.readFileSync(path.resolve(keystorePath), "utf8");
    const wallet = await ethers.Wallet.fromEncryptedJson(json, password);
    const deployer = wallet.connect(ethers.provider);

    console.log(`Deployer loaded: ${deployer.address}`);
    console.log(`Granting roles to: ${targetAddress}`);

    // Load contract addresses
    const packageRegistryAddr = process.env.PACKAGE_REGISTRY_ADDRESS;
    const analysisResultsAddr = process.env.ANALYSIS_RESULTS_ADDRESS;

    if (!packageRegistryAddr || !analysisResultsAddr) {
        console.error("Contract addresses not found in .env");
        process.exit(1);
    }

    // Define Roles
    const CERBERUS_ROLE = ethers.id("CERBERUS_ROLE"); // ethers v6 use .id or .keccak256(toUtf8Bytes(..))
    const ARGUS_ROLE = ethers.id("ARGUS_ROLE");

    // Connect to Contracts with explicit typing
    const registry = PackageRegistry__factory.connect(packageRegistryAddr, deployer);
    const results = AnalysisResults__factory.connect(analysisResultsAddr, deployer);

    // Grant CERBERUS_ROLE on Registry
    console.log("Granting CERBERUS_ROLE...");
    const tx1 = await registry.grantRole(CERBERUS_ROLE, targetAddress);
    console.log(`Tx sent: ${tx1.hash}`);
    await tx1.wait();
    console.log("CERBERUS_ROLE granted");

    // Grant ARGUS_ROLE on Results
    console.log("Granting ARGUS_ROLE...");
    const tx2 = await results.grantRole(ARGUS_ROLE, targetAddress);
    console.log(`Tx sent: ${tx2.hash}`);
    await tx2.wait();
    console.log("ARGUS_ROLE granted");

    console.log("All roles granted successfully!");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
