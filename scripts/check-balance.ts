import { ethers } from "hardhat";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function main() {
    const provider = new ethers.JsonRpcProvider(process.env.AMOY_RPC_URL || "https://rpc-amoy.polygon.technology");
    const password = process.env.WALLET_PASSWORD!;

    console.log("Checking deployer balance on Amoy...");

    if (!fs.existsSync("./secrets/deployer.json")) {
        console.error("❌ Deployer keystore not found in ./secrets/deployer.json");
        return;
    }

    try {
        const wallet = await ethers.Wallet.fromEncryptedJson(fs.readFileSync("./secrets/deployer.json", "utf8"), password);
        const address = wallet.address;
        console.log(`Deployer Address: ${address}`);

        const balance = await provider.getBalance(address);
        const balanceStart = ethers.formatEther(balance);
        console.log(`Balance: ${balanceStart} MATIC`);

        if (balance < ethers.parseEther("0.1")) {
            console.warn("⚠️  Warning: Balance is low. You might need more MATIC for deployment.");
            console.log("Get free MATIC here: https://faucet.polygon.technology/");
        } else {
            console.log("✅ Balance looks sufficient for deployment.");
        }
    } catch (error) {
        console.error("Error decrypting wallet or fetching balance:", error);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
