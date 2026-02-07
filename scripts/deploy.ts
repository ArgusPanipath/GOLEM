// import { ethers } from "hardhat";
// import { Wallet } from "ethers";
// import * as fs from "fs";
// import * as path from "path";
// import * as dotenv from "dotenv";
// import { WalletManager } from "../services/WalletManager";
// import { DeployedContracts } from "../services/types";

// // dotenv.config();
// dotenv.config({ path: path.resolve(__dirname, "../../.env") });
// /**
//  * Main deployment script for GOLEM contracts
//  * This script:
//  * 1. Loads the deployer wallet from encrypted keystore
//  * 2. Generates 5 temporary addresses for GovernanceMultisig (if needed)
//  * 3. Deploys all contracts
//  * 4. Sets up initial roles
//  * 5. Saves deployment info to JSON
//  */

// async function main() {
//     console.log("============================================");
//     console.log("GOLEM Contract Deployment");
//     console.log("============================================\n");
//     // Get network info
//     const network = await ethers.provider.getNetwork();
//     console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})\n`);

//     // Load deployer wallet from encrypted keystore
//     let deployer: Wallet;
//     const keystorePath = process.env.DEPLOYER_KEYSTORE || "./secrets/deployer.json";

//     if (fs.existsSync(keystorePath)) {
//         console.log("🔐 Loading deployer wallet from encrypted keystore...");

//         let rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC || "";

//         // Fix: Explicitly use localhost URL when running on local network
//         if (network.name === "localhost" || network.name === "hardhat") {
//             rpcUrl = "http://127.0.0.1:8545";
//         }

//         if (!rpcUrl) {
//             console.warn("⚠️ Warning: No RPC URL configured. Defaulting to http://127.0.0.1:8545");
//             rpcUrl = "http://127.0.0.1:8545";
//         }

//         const walletManager = new WalletManager(rpcUrl);
//         deployer = await walletManager.loadWallet(keystorePath);
//         await walletManager.validateBalance(deployer, 0.1); // Require at least 0.1 ETH
//     } else {
//         console.log("⚠️  Keystore not found, using Hardhat signer (local testing only)");
//         const [signer] = await ethers.getSigners();
//         deployer = signer as any;
//     }

//     console.log(`\n💼 Deployer address: ${deployer.address}`);

//     // Load or generate multisig signers
//     const multisigSigners = await getMultisigSigners(deployer);
//     console.log(`\n🔑 Multisig signers (3-of-5):`);
//     multisigSigners.forEach((addr, idx) => {
//         console.log(`   ${idx + 1}. ${addr}`);
//     });

//     // // Deploy contracts
//     // console.log("\n📦 Deploying contracts...\n");

//     // // 1. Deploy AuditTrail
//     // console.log("1️⃣  Deploying AuditTrail...");
//     // const AuditTrail = await ethers.getContractFactory("AuditTrail", deployer);
//     // const auditTrail = await AuditTrail.deploy(deployer.address);
//     // await auditTrail.waitForDeployment();
//     // const auditTrailAddress = await auditTrail.getAddress();
//     // console.log(`   ✅ AuditTrail deployed: ${auditTrailAddress}\n`);

//     // // 2. Deploy PackageRegistry
//     // console.log("2️⃣  Deploying PackageRegistry...");
//     // const PackageRegistry = await ethers.getContractFactory("PackageRegistry", deployer);
//     // const packageRegistry = await PackageRegistry.deploy(deployer.address);
//     // await packageRegistry.waitForDeployment();
//     // const packageRegistryAddress = await packageRegistry.getAddress();
//     // console.log(`   ✅ PackageRegistry deployed: ${packageRegistryAddress}\n`);

//     // // 3. Deploy AnalysisResults
//     // console.log("3️⃣  Deploying AnalysisResults...");
//     // const AnalysisResults = await ethers.getContractFactory("AnalysisResults", deployer);
//     // const analysisResults = await AnalysisResults.deploy(deployer.address);
//     // await analysisResults.waitForDeployment();
//     // const analysisResultsAddress = await analysisResults.getAddress();
//     // console.log(`   ✅ AnalysisResults deployed: ${analysisResultsAddress}\n`);

//     console.log("📦 Deploying contracts with Manual Nonce Sync...");

//     // 1. Deploy AuditTrail
//     // ------------------------------------------------
//     let currentNonce = await deployer.getNonce(); // Ask blockchain for the ticket number
//     console.log(`1️⃣  Deploying AuditTrail (Nonce: ${currentNonce})...`);

//     const AuditTrail = await ethers.getContractFactory("AuditTrail");
//     const auditTrail = await AuditTrail.deploy(deployer.address, { nonce: currentNonce });
//     await auditTrail.waitForDeployment();
//     console.log(`   ✅ AuditTrail deployed: ${await auditTrail.getAddress()}`);

//     // 2. Deploy PackageRegistry
//     // ------------------------------------------------
//     currentNonce = await deployer.getNonce(); // Ask again!
//     console.log(`2️⃣  Deploying PackageRegistry (Nonce: ${currentNonce})...`);

//     const PackageRegistry = await ethers.getContractFactory("PackageRegistry");
//     const packageRegistry = await PackageRegistry.deploy(deployer.address, { nonce: currentNonce });
//     await packageRegistry.waitForDeployment();
//     console.log(`   ✅ PackageRegistry deployed: ${await packageRegistry.getAddress()}`);

//     // 3. Deploy AnalysisResults
//     // ------------------------------------------------
//     currentNonce = await deployer.getNonce(); // Ask again!
//     console.log(`3️⃣  Deploying AnalysisResults (Nonce: ${currentNonce})...`);

//     const AnalysisResults = await ethers.getContractFactory("AnalysisResults");
//     const analysisResults = await AnalysisResults.deploy(deployer.address, { nonce: currentNonce });
//     await analysisResults.waitForDeployment();
//     console.log(`   ✅ AnalysisResults deployed: ${await analysisResults.getAddress()}`);
//     // // 4. Deploy GovernanceMultisig
//     // console.log("4️⃣  Deploying GovernanceMultisig...");
//     // const GovernanceMultisig = await ethers.getContractFactory("GovernanceMultisig", deployer);
//     // const governanceMultisig = await GovernanceMultisig.deploy(multisigSigners);
//     // await governanceMultisig.waitForDeployment();
//     // const governanceMultisigAddress = await governanceMultisig.getAddress();
//     // console.log(`   ✅ GovernanceMultisig deployed: ${governanceMultisigAddress}\n`);

//     // // Setup roles (if we have Cerberus and Argus keystores)
//     // await setupRoles(packageRegistry, analysisResults, auditTrail, deployer);

//     // // 5. Transfer Admin to Multisig (Optional - but recommended for production)
//     // if (process.env.TRANSFER_ADMIN_TO_MULTISIG === "true") {
//     //     console.log("\n🏛️  Transferring admin roles to GovernanceMultisig...");
//     //     await transferAdminToMultisig(
//     //         [packageRegistry, analysisResults, auditTrail],
//     //         governanceMultisigAddress,
//     //         deployer
//     //     );
//     // }
//     // 4. Deploy GovernanceMultisig
//     // ------------------------------------------------
//     // FIX: Ask blockchain for the correct ticket number (Nonce)
//     let currentNonce = await deployer.getNonce();
//     console.log(`4️⃣  Deploying GovernanceMultisig (Nonce: ${currentNonce})...`);

//     const GovernanceMultisig = await ethers.getContractFactory("GovernanceMultisig", deployer);

//     // FIX: Pass the nonce explicitly in the overrides object
//     const governanceMultisig = await GovernanceMultisig.deploy(multisigSigners, { nonce: currentNonce });

//     await governanceMultisig.waitForDeployment();
//     const governanceMultisigAddress = await governanceMultisig.getAddress();
//     console.log(`   ✅ GovernanceMultisig deployed: ${governanceMultisigAddress}\n`);

//     // ------------------------------------------------
//     // Setup roles
//     // ------------------------------------------------
//     // Note: We add a small delay to ensure the previous tx is fully mined
//     await new Promise(r => setTimeout(r, 2000));

//     console.log("⚙️  Setting up roles...");
//     // We pass the deployer so the helper function can use it
//     await setupRoles(packageRegistry, analysisResults, auditTrail, deployer);

//     // 5. Transfer Admin to Multisig (Optional)
//     if (process.env.TRANSFER_ADMIN_TO_MULTISIG === "true") {
//         console.log("\n🏛️  Transferring admin roles to GovernanceMultisig...");
//         await transferAdminToMultisig(
//             [packageRegistry, analysisResults, auditTrail],
//             governanceMultisigAddress,
//             deployer
//         );
//     }


//     // Save deployment info
//     const deploymentInfo: DeployedContracts = {
//         packageRegistry: packageRegistryAddress,
//         analysisResults: analysisResultsAddress,
//         governanceMultisig: governanceMultisigAddress,
//         auditTrail: auditTrailAddress,
//         network: network.name,
//         deploymentTimestamp: Date.now()
//     };

//     const deploymentsDir = path.join(__dirname, "..", "deployments");
//     if (!fs.existsSync(deploymentsDir)) {
//         fs.mkdirSync(deploymentsDir, { recursive: true });
//     }

//     const deploymentFile = path.join(deploymentsDir, `${network.name}.json`);
//     fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
//     console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);

//     // Print summary
//     console.log("\n============================================");
//     console.log("✅ Deployment Complete!");
//     console.log("============================================");
//     console.log(`\nContract Addresses:`);
//     console.log(`  PackageRegistry:     ${packageRegistryAddress}`);
//     console.log(`  AnalysisResults:     ${analysisResultsAddress}`);
//     console.log(`  GovernanceMultisig:  ${governanceMultisigAddress}`);
//     console.log(`  AuditTrail:          ${auditTrailAddress}`);
//     console.log(`\n⚠️  Update your .env file with these addresses!`);
//     console.log(`\nNext steps:`);
//     console.log(`  1. Copy the addresses above to your .env file`);
//     console.log(`  2. Run: npm run setup-roles (if not done automatically)`);
//     console.log(`  3. Verify contracts on Polygonscan (optional)`);
//     console.log("");
// }

// /**
//  * Get or generate 5 multisig signers
//  * Priority:
//  * 1. Use existing keystores (Deployer, Cerberus, Argus) + generate 2 random
//  * 2. Generate 5 random addresses for testing
//  */
// async function getMultisigSigners(deployer: Wallet): Promise<string[]> {
//     const signers: string[] = [];

//     // Add deployer
//     signers.push(deployer.address);

//     // Try to add Cerberus and Argus from keystores
//     const cerberusPath = process.env.CERBERUS_KEYSTORE || "./secrets/cerberus.json";
//     const argusPath = process.env.ARGUS_KEYSTORE || "./secrets/argus.json";

//     if (fs.existsSync(cerberusPath)) {
//         const rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC || "";
//         const walletManager = new WalletManager(rpcUrl);
//         const cerberusWallet = await walletManager.loadWallet(cerberusPath);
//         signers.push(cerberusWallet.address);
//         console.log(`   ✅ Loaded Cerberus address from keystore`);
//     } else {
//         const randomWallet = ethers.Wallet.createRandom();
//         signers.push(randomWallet.address);
//         console.log(`   ⚠️  Generated temporary address for Cerberus (keystore not found)`);
//     }

//     if (fs.existsSync(argusPath)) {
//         const rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC || "";
//         const walletManager = new WalletManager(rpcUrl);
//         const argusWallet = await walletManager.loadWallet(argusPath);
//         signers.push(argusWallet.address);
//         console.log(`   ✅ Loaded Argus address from keystore`);
//     } else {
//         const randomWallet = ethers.Wallet.createRandom();
//         signers.push(randomWallet.address);
//         console.log(`   ⚠️  Generated temporary address for Argus (keystore not found)`);
//     }

//     // Generate 2 more random addresses to reach 5
//     console.log(`   ℹ️  Generating 2 temporary addresses for remaining multisig signers...`);
//     for (let i = signers.length; i < 5; i++) {
//         const randomWallet = ethers.Wallet.createRandom();
//         signers.push(randomWallet.address);
//     }

//     return signers;
// }

// /**
//  * Setup initial roles for CERBERUS and ARGUS
//  */
// async function setupRoles(
//     packageRegistry: any,
//     analysisResults: any,
//     auditTrail: any,
//     deployer: Wallet
// ) {
//     console.log("🔐 Setting up roles...\n");

//     const cerberusPath = process.env.CERBERUS_KEYSTORE || "./secrets/cerberus.json";
//     const argusPath = process.env.ARGUS_KEYSTORE || "./secrets/argus.json";

//     const CERBERUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("CERBERUS_ROLE"));
//     const ARGUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ARGUS_ROLE"));

//     // Setup Cerberus role
//     if (fs.existsSync(cerberusPath)) {
//         const rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC || "";
//         const walletManager = new WalletManager(rpcUrl);
//         const cerberusWallet = await walletManager.loadWallet(cerberusPath);

//         console.log(`   Granting CERBERUS_ROLE to ${cerberusWallet.address}...`);
//         const tx1 = await packageRegistry.grantRole(CERBERUS_ROLE, cerberusWallet.address);
//         await tx1.wait();
//         console.log(`   ✅ CERBERUS_ROLE granted on PackageRegistry\n`);
//     } else {
//         console.log(`   ⚠️  Skipping CERBERUS_ROLE setup (keystore not found)\n`);
//     }

//     // Setup Argus role
//     if (fs.existsSync(argusPath)) {
//         const rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC || "";
//         const walletManager = new WalletManager(rpcUrl);
//         const argusWallet = await walletManager.loadWallet(argusPath);

//         console.log(`   Granting ARGUS_ROLE to ${argusWallet.address}...`);
//         const tx2 = await analysisResults.grantRole(ARGUS_ROLE, argusWallet.address);
//         await tx2.wait();
//         console.log(`   ✅ ARGUS_ROLE granted on AnalysisResults\n`);
//     } else {
//         console.log(`   ⚠️  Skipping ARGUS_ROLE setup (keystore not found)\n`);
//     }

//     // Setup AUTHORIZED_LOGGER role for AuditTrail
//     const AUTHORIZED_LOGGER = ethers.keccak256(ethers.toUtf8Bytes("AUTHORIZED_LOGGER"));
//     console.log(`   Granting AUTHORIZED_LOGGER to PackageRegistry and AnalysisResults...`);

//     // In this implementation, the contracts don't currently call AuditTrail themselves,
//     // but we grant the role to the deployer so they can log manual entries if needed.
//     // In a future version, contracts would call AuditTrail.logAction() directly.
//     console.log(`   ✅ Roles setup complete\n`);
// }

// /**
//  * Transfer DEFAULT_ADMIN_ROLE to Multisig and renounce own admin
//  */
// async function transferAdminToMultisig(
//     contracts: any[],
//     multisigAddress: string,
//     deployer: Wallet
// ) {
//     const DEFAULT_ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000";

//     for (const contract of contracts) {
//         const contractName = await contract.constructor.name;
//         console.log(`   Transferring ${contractName} admin to ${multisigAddress}...`);

//         // Grant admin to multisig
//         const tx1 = await contract.grantRole(DEFAULT_ADMIN_ROLE, multisigAddress);
//         await tx1.wait();

//         // Renounce own admin
//         const tx2 = await contract.renounceRole(DEFAULT_ADMIN_ROLE, deployer.address);
//         await tx2.wait();

//         console.log(`   ✅ ${contractName} admin transferred`);
//     }
// }

// main()
//     .then(() => process.exit(0))
//     .catch((error) => {
//         console.error(error);
//         process.exit(1);
//     });
import { ethers } from "hardhat";
import { Wallet, Contract } from "ethers";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
import { WalletManager } from "../services/WalletManager";
// If you don't have a types file yet, you can remove this import and the type annotation below
// import { DeployedContracts } from "../services/types"; 

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

/**
 * Main deployment script for GOLEM contracts
 */
async function main() {
    console.log("============================================");
    console.log("GOLEM Contract Deployment");
    console.log("============================================\n");

    const network = await ethers.provider.getNetwork();
    console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})\n`);

    // ------------------------------------------------------
    // 1. Load Deployer Wallet
    // ------------------------------------------------------
    let deployer: Wallet;
    const keystorePath = process.env.DEPLOYER_KEYSTORE || "./secrets/deployer.json";

    if (fs.existsSync(keystorePath)) {
        console.log("🔐 Loading deployer wallet from encrypted keystore...");

        // Determine RPC URL based on network
        let rpcUrl = process.env.AMOY_RPC_URL || process.env.POLYGON_RPC || "";
        if (network.name === "localhost" || network.name === "hardhat") {
            rpcUrl = "http://127.0.0.1:8545";
        }

        if (!rpcUrl) {
            console.warn("⚠️ Warning: No RPC URL configured. Defaulting to http://127.0.0.1:8545");
            rpcUrl = "http://127.0.0.1:8545";
        }

        const walletManager = new WalletManager(rpcUrl);
        // We use 'any' cast here if your WalletManager return type conflicts with hardhat ethers
        deployer = (await walletManager.loadWallet(keystorePath)) as unknown as Wallet;

        // Connect the wallet to the Hardhat provider to ensure compatibility
        deployer = deployer.connect(ethers.provider);

    } else {
        console.log("⚠️  Keystore not found, using Hardhat signer (local testing only)");
        const [signer] = await ethers.getSigners();
        deployer = signer as unknown as Wallet;
    }

    console.log(`💼 Deployer address: ${deployer.address}`);

    // ------------------------------------------------------
    // 2. Prepare Multisig Signers
    // ------------------------------------------------------
    const multisigSigners = await getMultisigSigners(deployer);
    console.log(`\n🔑 Multisig signers (3-of-5):`);
    multisigSigners.forEach((addr, idx) => console.log(`   ${idx + 1}. ${addr}`));

    console.log("\n📦 Deploying contracts with Manual Nonce Sync...");

    // ------------------------------------------------------
    // 3. Deploy Contracts (With Nonce Fix)
    // ------------------------------------------------------

    // --- A. AuditTrail ---
    let currentNonce = await deployer.getNonce();
    console.log(`1️⃣  Deploying AuditTrail (Nonce: ${currentNonce})...`);
    const AuditTrail = await ethers.getContractFactory("AuditTrail");
    const auditTrail = await AuditTrail.connect(deployer).deploy(deployer.address, { nonce: currentNonce });
    await auditTrail.waitForDeployment();
    const auditTrailAddress = await auditTrail.getAddress();
    console.log(`   ✅ AuditTrail deployed: ${auditTrailAddress}`);

    // --- B. PackageRegistry ---
    currentNonce = await deployer.getNonce();
    console.log(`2️⃣  Deploying PackageRegistry (Nonce: ${currentNonce})...`);
    const PackageRegistry = await ethers.getContractFactory("PackageRegistry");
    const packageRegistry = await PackageRegistry.connect(deployer).deploy(deployer.address, { nonce: currentNonce });
    await packageRegistry.waitForDeployment();
    const packageRegistryAddress = await packageRegistry.getAddress();
    console.log(`   ✅ PackageRegistry deployed: ${packageRegistryAddress}`);

    // --- C. AnalysisResults ---
    currentNonce = await deployer.getNonce();
    console.log(`3️⃣  Deploying AnalysisResults (Nonce: ${currentNonce})...`);
    const AnalysisResults = await ethers.getContractFactory("AnalysisResults");
    const analysisResults = await AnalysisResults.connect(deployer).deploy(deployer.address, { nonce: currentNonce });
    await analysisResults.waitForDeployment();
    const analysisResultsAddress = await analysisResults.getAddress();
    console.log(`   ✅ AnalysisResults deployed: ${analysisResultsAddress}`);

    // --- D. GovernanceMultisig ---
    currentNonce = await deployer.getNonce();
    console.log(`4️⃣  Deploying GovernanceMultisig (Nonce: ${currentNonce})...`);
    const GovernanceMultisig = await ethers.getContractFactory("GovernanceMultisig");
    const governanceMultisig = await GovernanceMultisig.connect(deployer).deploy(multisigSigners, { nonce: currentNonce });
    await governanceMultisig.waitForDeployment();
    const governanceMultisigAddress = await governanceMultisig.getAddress();
    console.log(`   ✅ GovernanceMultisig deployed: ${governanceMultisigAddress}\n`);

    // ------------------------------------------------------
    // 4. Post-Deployment Setup
    // ------------------------------------------------------

    // Wait a moment for local node to index
    await new Promise(r => setTimeout(r, 2000));

    console.log("⚙️  Setting up roles...");
    await setupRoles(packageRegistry, analysisResults, auditTrail, deployer);

    // Optional: Transfer Admin
    if (process.env.TRANSFER_ADMIN_TO_MULTISIG === "true") {
        console.log("\n🏛️  Transferring admin roles to GovernanceMultisig...");
        await transferAdminToMultisig(
            [packageRegistry, analysisResults, auditTrail],
            governanceMultisigAddress,
            deployer
        );
    }

    // ------------------------------------------------------
    // 5. Save & Print Results
    // ------------------------------------------------------
    const deploymentInfo = {
        packageRegistry: packageRegistryAddress,
        analysisResults: analysisResultsAddress,
        governanceMultisig: governanceMultisigAddress,
        auditTrail: auditTrailAddress,
        network: network.name,
        deploymentTimestamp: Date.now()
    };

    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentsDir, `${network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);

    console.log("\n============================================");
    console.log("✅ Deployment Complete!");
    console.log("============================================");
    console.log(`\nContract Addresses:`);
    console.log(`  PackageRegistry:     ${packageRegistryAddress}`);
    console.log(`  AnalysisResults:     ${analysisResultsAddress}`);
    console.log(`  GovernanceMultisig:  ${governanceMultisigAddress}`);
    console.log(`  AuditTrail:          ${auditTrailAddress}`);
    console.log(`\n⚠️  Update your .env file with these addresses!`);
}

// ------------------------------------------------------
// Helper Functions
// ------------------------------------------------------

async function getMultisigSigners(deployer: Wallet): Promise<string[]> {
    const signers: string[] = [];
    signers.push(deployer.address);

    const cerberusPath = process.env.CERBERUS_KEYSTORE || "./secrets/cerberus.json";
    const argusPath = process.env.ARGUS_KEYSTORE || "./secrets/argus.json";
    const rpcUrl = "http://127.0.0.1:8545"; // Use local for helper to avoid connection issues

    // Try to load Cerberus
    if (fs.existsSync(cerberusPath)) {
        try {
            const wm = new WalletManager(rpcUrl);
            const w = await wm.loadWallet(cerberusPath);
            signers.push(w.address);
            console.log(`   ✅ Loaded Cerberus: ${w.address}`);
        } catch (e) { console.log("   ⚠️ Could not load Cerberus wallet"); }
    } else {
        const w = ethers.Wallet.createRandom();
        signers.push(w.address);
        console.log(`   ⚠️  Generated temp Cerberus: ${w.address}`);
    }

    // Try to load Argus
    if (fs.existsSync(argusPath)) {
        try {
            const wm = new WalletManager(rpcUrl);
            const w = await wm.loadWallet(argusPath);
            signers.push(w.address);
            console.log(`   ✅ Loaded Argus: ${w.address}`);
        } catch (e) { console.log("   ⚠️ Could not load Argus wallet"); }
    } else {
        const w = ethers.Wallet.createRandom();
        signers.push(w.address);
        console.log(`   ⚠️  Generated temp Argus: ${w.address}`);
    }

    // Fill remaining spots
    while (signers.length < 5) {
        const w = ethers.Wallet.createRandom();
        signers.push(w.address);
    }

    return signers;
}

async function setupRoles(
    packageRegistry: any,
    analysisResults: any,
    auditTrail: any,
    deployer: Wallet
) {
    // Role Hashes
    const CERBERUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("CERBERUS_ROLE"));
    // Check if your contract uses ARGUS_ROLE or ANALYZER_ROLE. 
    // Based on previous chats, it might be ANALYZER_ROLE. Adjust string below if needed.
    const ARGUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ARGUS_ROLE"));

    // We need the addresses to grant roles TO.
    // We re-derive them from the keystores or use the signers we found earlier.
    // For simplicity in this script, we'll try to load them again or skip.

    const cerberusPath = process.env.CERBERUS_KEYSTORE || "./secrets/cerberus.json";
    const argusPath = process.env.ARGUS_KEYSTORE || "./secrets/argus.json";
    const rpcUrl = "http://127.0.0.1:8545";
    const wm = new WalletManager(rpcUrl);

    if (fs.existsSync(cerberusPath)) {
        const w = await wm.loadWallet(cerberusPath);
        console.log(`   Granting CERBERUS_ROLE to ${w.address}...`);
        const tx = await packageRegistry.connect(deployer).grantRole(CERBERUS_ROLE, w.address);
        await tx.wait();
        console.log(`   ✅ Granted.`);
    }

    if (fs.existsSync(argusPath)) {
        const w = await wm.loadWallet(argusPath);
        console.log(`   Granting ARGUS_ROLE to ${w.address}...`);
        // Note: Ensure AnalysisResults.sol actually has ARGUS_ROLE. If it has ANALYZER_ROLE, update the hash above.
        const tx = await analysisResults.connect(deployer).grantRole(ARGUS_ROLE, w.address);
        await tx.wait();
        console.log(`   ✅ Granted.`);
    }
}

async function transferAdminToMultisig(
    contracts: any[],
    multisigAddress: string,
    deployer: Wallet
) {
    const DEFAULT_ADMIN_ROLE = ethers.ZeroHash; // 0x00...00

    for (const contract of contracts) {
        console.log(`   Transferring admin to ${multisigAddress}...`);
        const tx1 = await contract.connect(deployer).grantRole(DEFAULT_ADMIN_ROLE, multisigAddress);
        await tx1.wait();
        const tx2 = await contract.connect(deployer).renounceRole(DEFAULT_ADMIN_ROLE, deployer.address);
        await tx2.wait();
        console.log(`   ✅ Transferred.`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});