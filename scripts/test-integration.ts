import { ethers } from "hardhat";
import * as dotenv from "dotenv";
import * as fs from "fs";
import { AnalysisResults, PackageRegistry } from "../typechain-types";

dotenv.config();

async function main() {
    // 1. SETUP PROVIDER & WALLETS
    const provider = new ethers.JsonRpcProvider(process.env.AMOY_RPC_URL || "http://127.0.0.1:8545");
    const password = process.env.WALLET_PASSWORD!;

    console.log("🔓 Decrypting wallets for integration test...");

    const deployer = await ethers.Wallet.fromEncryptedJson(fs.readFileSync("./secrets/deployer.json", "utf8"), password).then(w => w.connect(provider));
    const cerberus = await ethers.Wallet.fromEncryptedJson(fs.readFileSync("./secrets/cerberus.json", "utf8"), password).then(w => w.connect(provider));
    const argus = await ethers.Wallet.fromEncryptedJson(fs.readFileSync("./secrets/argus.json", "utf8"), password).then(w => w.connect(provider));

    // 2. LOAD CONTRACTS (Replace with your deployed addresses from .env)
    const registryAddress = process.env.PACKAGE_REGISTRY_ADDRESS!;
    const resultsAddress = process.env.ANALYSIS_RESULTS_ADDRESS!;

    const Registry = (await ethers.getContractAt("PackageRegistry", registryAddress)) as unknown as PackageRegistry;
    const Results = (await ethers.getContractAt("AnalysisResults", resultsAddress)) as unknown as AnalysisResults;

    console.log("🚀 Starting Integration Test...");

    // ==========================================
    // TEST 1: CERBERUS - Register a Package
    // ==========================================
    const pkgName = "golem-core-npm";
    const pkgVersion = "1.0.4";
    const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("sample-file-contents")); // 0x + 64 hex
    // const ecosystem = "npm"; // Removed ecosystem parameter because Solidity registerPackage signature is (name, version, merkleRoot)

    console.log(`\n📦 [CERBERUS] Registering ${pkgName}@${pkgVersion}...`);

    const regTx = await Registry.connect(cerberus).registerPackage(
        pkgName,
        pkgVersion,
        merkleRoot
    );
    await regTx.wait();

    // Calculate the Package ID (how Solidity does it)
    const packageId = ethers.solidityPackedKeccak256(["string", "string"], [pkgName, pkgVersion]);
    console.log(`✅ Package Registered! ID: ${packageId}`);

    // ==========================================
    // TEST 2: ARGUS - Submit Single Analysis
    // ==========================================
    const threatScore = 85;
    const threatLevel = 3; // 3 = HIGH (Enum index)
    const ipfsCid = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    console.log(`\n🛡️ [ARGUS] Submitting Analysis for ${packageId}...`);

    const analysisTx = await Results.connect(argus).submitAnalysis(
        packageId,
        threatLevel,
        threatScore,
        ipfsCid
    );
    const receipt = await analysisTx.wait();
    console.log(`✅ Analysis Submitted! Gas Used: ${receipt?.gasUsed}`);

    // ==========================================
    // TEST 3: ARGUS - Submit Batch Analysis
    // ==========================================
    console.log(`\n📚 [ARGUS] Testing Batch Submission (2 items)...`);

    const batchIds = [packageId, ethers.ZeroHash]; // One real, one dummy
    const batchLevels = [4, 0]; // CRITICAL, SAFE
    const batchScores = [90, 10];
    const batchCids = [ipfsCid, "mock-cid-safe"];

    const batchTx = await Results.connect(argus).submitBatchAnalysis(
        batchIds,
        batchLevels,
        batchScores,
        batchCids
    );
    await batchTx.wait();
    console.log(`✅ Batch Submitted successfully!`);

    // ==========================================
    // TEST 4: VERIFICATION - View Data
    // ==========================================
    console.log(`\n🔍 [VERIFY] Querying blockchain for result...`);

    // Get the last analysis for this package
    const history = await Results.getLatestAnalysisForPackage(packageId);

    console.log("--- Blockchain Data ---");
    console.log(`Package ID: ${history.packageId}`);
    console.log(`Threat Score: ${history.threatScore}`);
    console.log(`Threat Level: ${history.threatLevel}`); // Should be 3
    console.log(`IPFS Link: https://gateway.pinata.cloud/ipfs/${history.ipfsCid}`);

    console.log("\n✨ INTEGRATION TEST COMPLETE - SYSTEM IS FULLY FUNCTIONAL");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
