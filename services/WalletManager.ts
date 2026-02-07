import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

/**
 * WalletManager - Handles encrypted keystore loading
 * SECURITY: Uses encrypted JSON keystores only, no plain text keys
 */
export class WalletManager {
    private provider: ethers.JsonRpcProvider;

    constructor(rpcUrl: string) {
        this.provider = new ethers.JsonRpcProvider(rpcUrl);
    }

    /**
     * Load wallet from encrypted JSON keystore
     * @param keystorePath Path to the encrypted keystore file
     * @param password Password to decrypt (from DECRYPT_PWD env var)
     * @returns Connected wallet instance
     */
    async loadWallet(keystorePath: string, password?: string): Promise<ethers.Wallet> {
        // Get password from environment if not provided
        // Support both WALLET_PASSWORD and DECRYPT_PWD for compatibility
        const decryptPassword = password || process.env.WALLET_PASSWORD || process.env.DECRYPT_PWD;

        if (!decryptPassword) {
            throw new Error(
                "Decryption password not provided. Set WALLET_PASSWORD or DECRYPT_PWD in .env file or pass as parameter."
            );
        }

        // Check if keystore file exists
        if (!fs.existsSync(keystorePath)) {
            throw new Error(`Keystore file not found: ${keystorePath}`);
        }

        // Read the encrypted JSON
        const keystoreJson = fs.readFileSync(keystorePath, "utf8");

        try {
            // Decrypt the keystore using ethers v6
            console.log(`🔓 Decrypting keystore: ${path.basename(keystorePath)}...`);
            const wallet = await ethers.Wallet.fromEncryptedJson(keystoreJson, decryptPassword);

            // Connect to provider
            const connectedWallet = wallet.connect(this.provider);

            console.log(`✅ Wallet loaded successfully`);
            console.log(`   Address: ${connectedWallet.address}`);

            return connectedWallet;
        } catch (error) {
            throw new Error(`Failed to decrypt keystore: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Load wallet from path specified in environment variable
     * @param envVarName Environment variable containing keystore path
     * @returns Connected wallet instance
     */
    async loadWalletFromEnv(envVarName: string): Promise<ethers.Wallet> {
        const keystorePath = process.env[envVarName];

        if (!keystorePath) {
            throw new Error(`Environment variable ${envVarName} not set`);
        }

        return this.loadWallet(keystorePath);
    }

    /**
     * Get the provider instance
     */
    getProvider(): ethers.JsonRpcProvider {
        return this.provider;
    }

    /**
     * Validate that a wallet has sufficient balance for transactions
     * @param wallet Wallet to check
     * @param minimumBalance Minimum balance in ETH (default: 0.01)
     */
    async validateBalance(wallet: ethers.Wallet, minimumBalance: number = 0.01): Promise<void> {
        const balance = await this.provider.getBalance(wallet.address);
        const balanceEth = Number(ethers.formatEther(balance));

        console.log(`💰 Wallet balance: ${balanceEth.toFixed(6)} ETH`);

        if (balanceEth < minimumBalance) {
            throw new Error(
                `Insufficient balance. Required: ${minimumBalance} ETH, Current: ${balanceEth.toFixed(6)} ETH`
            );
        }
    }
}
