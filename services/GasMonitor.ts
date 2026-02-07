import axios from "axios";
import { GasPrice } from "./types";

/**
 * GasMonitor - Fetches and caches gas prices from Polygon Gas Station
 */
export class GasMonitor {
    private gasStationUrl: string;
    private cachedGasPrice: GasPrice | null = null;
    private lastFetchTime: number = 0;
    private cacheDurationMs: number = 30000; // 30 seconds

    constructor(gasStationUrl?: string) {
        this.gasStationUrl = gasStationUrl ||
            process.env.POLYGON_GAS_STATION_URL ||
            "https://gasstation.polygon.technology/v2";
    }

    /**
     * Fetch current gas prices from Polygon Gas Station
     * @returns Gas price data
     */
    async fetchGasPrice(): Promise<GasPrice> {
        const now = Date.now();

        // Return cached data if still valid
        if (this.cachedGasPrice && (now - this.lastFetchTime) < this.cacheDurationMs) {
            return this.cachedGasPrice;
        }

        try {
            const response = await axios.get(this.gasStationUrl);
            const data = response.data;

            // Parse the response (Polygon Gas Station v2 format)
            this.cachedGasPrice = {
                safeLow: Math.ceil(data.safeLow?.maxFee || data.safeLow || 30),
                standard: Math.ceil(data.standard?.maxFee || data.standard || 50),
                fast: Math.ceil(data.fast?.maxFee || data.fast || 100),
                fastest: Math.ceil(data.fastest?.maxFee || data.fastest || 150),
                blockTime: data.blockTime || 2,
                blockNumber: data.blockNumber || 0
            };

            this.lastFetchTime = now;

            console.log(`⛽ Gas prices updated: 
                SafeLow: ${this.cachedGasPrice.safeLow} gwei
                Standard: ${this.cachedGasPrice.standard} gwei
                Fast: ${this.cachedGasPrice.fast} gwei`);

            return this.cachedGasPrice;
        } catch (error) {
            console.error("Failed to fetch gas price:", error);

            // Return cached data if available, otherwise use defaults
            if (this.cachedGasPrice) {
                console.warn("Using cached gas price data");
                return this.cachedGasPrice;
            }

            // Fallback to conservative defaults
            console.warn("Using default gas price estimates");
            return {
                safeLow: 30,
                standard: 50,
                fast: 100,
                fastest: 150,
                blockTime: 2,
                blockNumber: 0
            };
        }
    }

    /**
     * Check if current gas price is acceptable
     * @param thresholdGwei Maximum acceptable gas price in gwei
     * @returns true if should proceed, false if should wait
     */
    async shouldProceed(thresholdGwei: number): Promise<boolean> {
        const gasPrice = await this.fetchGasPrice();
        const currentPrice = gasPrice.standard;

        if (currentPrice > thresholdGwei) {
            console.log(`⚠️  Gas price too high: ${currentPrice} gwei (threshold: ${thresholdGwei} gwei)`);
            console.log(`   Recommendation: WAIT`);
            return false;
        }

        console.log(`✅ Gas price acceptable: ${currentPrice} gwei (threshold: ${thresholdGwei} gwei)`);
        return true;
    }

    /**
     * Get recommended gas price for transaction
     * @param priority "safeLow" | "standard" | "fast" | "fastest"
     * @returns Gas price in gwei
     */
    async getRecommendedGasPrice(priority: "safeLow" | "standard" | "fast" | "fastest" = "standard"): Promise<number> {
        const gasPrice = await this.fetchGasPrice();
        return gasPrice[priority];
    }
}
