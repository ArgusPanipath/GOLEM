import { ethers } from "ethers";
import * as dotenv from "dotenv";
import { WalletManager } from "./WalletManager";
import { GasMonitor } from "./GasMonitor";
import { IPFSUploader } from "./IPFSUploader";
import { AnalysisResult, BatchConfig, ThreatLevel } from "./types";

dotenv.config();

/**
 * BatchWriter - Buffers analysis results and flushes to blockchain
 * 
 * Features:
 * - Buffer management (flush at 50 items OR 5 minutes)
 * - Gas optimization (pauses when gas > 300 gwei)
 * - Encrypted keystore wallet loading
 * - IPFS upload before blockchain submission
 * - Retry logic with exponential backoff
 */
export class BatchWriter {
    private buffer: Array<AnalysisResult & { packageId: string, ipfsCid: string }> = [];
    private wallet: ethers.Wallet;
    private contractAddress: string;
    private contract: ethers.Contract;
    private gasMonitor: GasMonitor;
    private ipfsUploader: IPFSUploader;
    private config: BatchConfig;
    private flushTimer: NodeJS.Timeout | null = null;
    private isProcessing: boolean = false;

    // Contract ABI for AnalysisResults.submitBatchAnalysis
    private readonly CONTRACT_ABI = [
        "function submitBatchAnalysis(bytes32[] packageIds, uint8[] threatLevels, uint256[] threatScores, string[] ipfsCids) returns (bytes32[])",
        "function submitAnalysis(bytes32 packageId, uint8 threatLevel, uint256 threatScore, string ipfsCid) returns (bytes32)"
    ];

    constructor(
        wallet: ethers.Wallet,
        contractAddress: string,
        config?: Partial<BatchConfig>
    ) {
        this.wallet = wallet;
        this.contractAddress = contractAddress;
        this.contract = new ethers.Contract(contractAddress, this.CONTRACT_ABI, wallet);
        this.gasMonitor = new GasMonitor();
        this.ipfsUploader = new IPFSUploader(process.env.USE_MOCK_IPFS === "true");

        // Default configuration
        this.config = {
            batchSize: config?.batchSize || Number(process.env.BATCH_SIZE) || 50,
            batchTimeoutMs: config?.batchTimeoutMs || Number(process.env.BATCH_TIMEOUT_MS) || 300000, // 5 minutes
            gasPriceThresholdGwei: config?.gasPriceThresholdGwei || Number(process.env.GAS_PRICE_THRESHOLD_GWEI) || 300
        };

        console.log("📊 BatchWriter initialized");
        console.log(`   Batch size: ${this.config.batchSize}`);
        console.log(`   Batch timeout: ${this.config.batchTimeoutMs / 1000}s`);
        console.log(`   Gas threshold: ${this.config.gasPriceThresholdGwei} gwei`);
        console.log(`   Contract: ${this.contractAddress}`);
        console.log(`   Wallet: ${this.wallet.address}`);
    }

    /**
     * Add an analysis result to the buffer
     * Automatically uploads to IPFS before buffering
     */
    async addResult(result: AnalysisResult): Promise<void> {
        let finalPackageId = result.packageId;

        // Automatically fill packageId if missing (as we were doing before)
        if (!finalPackageId && result.packageName && result.packageVersion) {
            console.log(`🔄 Automatically computing packageId for ${result.packageName}@${result.packageVersion}`);
            finalPackageId = ethers.solidityPackedKeccak256(
                ["string", "string"],
                [result.packageName, result.packageVersion]
            );
        }

        if (!finalPackageId) {
            throw new Error("Cannot add result: packageId missing and cannot be computed (packageName/version missing)");
        }

        console.log(`➕ Adding analysis result for package: ${finalPackageId}`);

        // Upload to IPFS first
        console.log(`   Uploading to IPFS...`);
        const ipfsResult = await this.ipfsUploader.upload(result.rawData);

        // Add to buffer with IPFS CID
        this.buffer.push({
            ...result,
            packageId: finalPackageId,
            ipfsCid: ipfsResult.cid
        });

        console.log(`   Buffer size: ${this.buffer.length}/${this.config.batchSize}`);

        // Check if we should flush
        if (this.buffer.length >= this.config.batchSize) {
            console.log(`✅ Buffer full (${this.buffer.length}), triggering flush`);
            await this.flush();
        } else {
            // Reset the timer
            this.resetFlushTimer();
        }
    }

    /**
     * Reset the flush timer
     */
    private resetFlushTimer(): void {
        if (this.flushTimer) {
            clearTimeout(this.flushTimer);
        }

        this.flushTimer = setTimeout(async () => {
            if (this.buffer.length > 0) {
                console.log(`⏰ Timeout reached, triggering flush (${this.buffer.length} items)`);
                await this.flush();
            }
        }, this.config.batchTimeoutMs);
    }

    /**
     * Flush the buffer to blockchain
     */
    async flush(): Promise<void> {
        // Prevent concurrent flushes
        if (this.isProcessing) {
            console.log("⚠️  Flush already in progress, skipping");
            return;
        }

        if (this.buffer.length === 0) {
            console.log("ℹ️  Buffer empty, nothing to flush");
            return;
        }

        this.isProcessing = true;

        try {
            // Check gas price
            const shouldProceed = await this.gasMonitor.shouldProceed(this.config.gasPriceThresholdGwei);

            if (!shouldProceed) {
                console.log("⏸️  Pausing due to high gas prices. Will retry later...");
                // Retry after 1 minute
                setTimeout(() => this.flush(), 60000);
                this.isProcessing = false;
                return;
            }

            // Prepare batch data
            const count = this.buffer.length;
            const packageIds: string[] = [];
            const threatLevels: number[] = [];
            const threatScores: number[] = [];
            const ipfsCids: string[] = [];

            for (const item of this.buffer) {
                packageIds.push(item.packageId);
                threatLevels.push(item.threatLevel);
                threatScores.push(item.threatScore);
                ipfsCids.push(item.ipfsCid);
            }

            console.log(`🚀 Submitting batch of ${count} analyses to blockchain...`);

            // Submit to blockchain with retry logic
            await this.submitWithRetry(packageIds, threatLevels, threatScores, ipfsCids);

            // Clear the buffer
            this.buffer = [];
            console.log(`✅ Batch submitted successfully, buffer cleared`);

            // Clear the timer
            if (this.flushTimer) {
                clearTimeout(this.flushTimer);
                this.flushTimer = null;
            }
        } catch (error) {
            console.error("❌ Failed to flush buffer:", error);
            throw error;
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Submit batch to blockchain with exponential backoff retry
     */
    private async submitWithRetry(
        packageIds: string[],
        threatLevels: number[],
        threatScores: number[],
        ipfsCids: string[],
        maxRetries: number = 3
    ): Promise<void> {
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`   Attempt ${attempt}/${maxRetries}...`);

                const tx = await this.contract.submitBatchAnalysis(
                    packageIds,
                    threatLevels,
                    threatScores,
                    ipfsCids
                );

                console.log(`   Transaction hash: ${tx.hash}`);
                console.log(`   Waiting for confirmation...`);

                const receipt = await tx.wait();
                console.log(`   ✅ Confirmed in block ${receipt.blockNumber}`);
                console.log(`   Gas used: ${receipt.gasUsed.toString()}`);

                return; // Success
            } catch (error) {
                lastError = error as Error;
                console.error(`   ❌ Attempt ${attempt} failed:`, error);

                if (attempt < maxRetries) {
                    const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
                    console.log(`   Retrying in ${delay / 1000}s...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }

        throw new Error(`Failed after ${maxRetries} attempts: ${lastError?.message}`);
    }

    /**
     * Get current buffer size
     */
    getBufferSize(): number {
        return this.buffer.length;
    }

    /**
     * Get buffer contents (for monitoring)
     */
    getBuffer(): Array<AnalysisResult & { ipfsCid: string }> {
        return [...this.buffer];
    }

    /**
     * Shutdown the batch writer gracefully
     */
    async shutdown(): Promise<void> {
        console.log("🛑 Shutting down BatchWriter...");

        if (this.flushTimer) {
            clearTimeout(this.flushTimer);
        }

        // Flush remaining items
        if (this.buffer.length > 0) {
            console.log(`   Flushing remaining ${this.buffer.length} items...`);
            await this.flush();
        }

        console.log("✅ BatchWriter shut down successfully");
    }
}

/**
 * Factory function to create BatchWriter from environment configuration
 */
export async function createBatchWriter(): Promise<BatchWriter> {
    const rpcUrl = process.env.POLYGON_MUMBAI_RPC || process.env.POLYGON_RPC;
    if (!rpcUrl) {
        throw new Error("RPC URL not configured in environment");
    }

    const contractAddress = process.env.ANALYSIS_RESULTS_ADDRESS;
    if (!contractAddress) {
        throw new Error("ANALYSIS_RESULTS_ADDRESS not configured in environment");
    }

    const keystorePath = process.env.ARGUS_KEYSTORE;
    if (!keystorePath) {
        throw new Error("ARGUS_KEYSTORE path not configured in environment");
    }

    console.log("🔧 Initializing BatchWriter from environment...");

    const walletManager = new WalletManager(rpcUrl);
    const wallet = await walletManager.loadWallet(keystorePath);
    await walletManager.validateBalance(wallet);

    return new BatchWriter(wallet, contractAddress);
}
