import axios from "axios";
import * as dotenv from "dotenv";
import { IPFSUploadResult } from "./types";

dotenv.config();

/**
 * IPFSUploader - Handles uploading analysis data to IPFS via Pinata
 * For now, this can be mocked or use Pinata API
 */
export class IPFSUploader {
    private pinataApiKey: string | undefined;
    private pinataSecretKey: string | undefined;
    private pinataJWT: string | undefined;
    private useMock: boolean;

    constructor(useMock: boolean = false) {
        this.pinataApiKey = process.env.PINATA_API_KEY;
        this.pinataSecretKey = process.env.PINATA_SECRET_KEY;
        this.pinataJWT = process.env.PINATA_JWT;
        this.useMock = useMock || (!this.pinataJWT && !this.pinataApiKey);

        if (this.useMock) {
            console.log("⚠️  IPFS Uploader running in MOCK mode");
        }
    }

    /**
     * Upload data to IPFS
     * @param data Analysis data to upload
     * @returns IPFS CID
     */
    async upload(data: any): Promise<IPFSUploadResult> {
        if (this.useMock) {
            return this.mockUpload(data);
        }

        return this.uploadToPinata(data);
    }

    /**
     * Mock IPFS upload for testing
     * Generates a fake CID based on content hash
     */
    private async mockUpload(data: any): Promise<IPFSUploadResult> {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 100));

        // Generate a mock CID (base58 format similar to IPFS CIDv0)
        const dataString = JSON.stringify(data);
        const hash = this.simpleHash(dataString);
        const mockCid = `Qm${hash.padEnd(44, "0")}`;

        console.log(`📦 [MOCK] Uploaded to IPFS: ${mockCid}`);

        return {
            cid: mockCid,
            timestamp: Date.now()
        };
    }

    /**
     * Upload to Pinata (real implementation)
     */
    private async uploadToPinata(data: any): Promise<IPFSUploadResult> {
        try {
            const url = "https://api.pinata.cloud/pinning/pinJSONToIPFS";

            const headers: any = {
                "Content-Type": "application/json"
            };

            // Use JWT if available, otherwise use API key/secret
            if (this.pinataJWT) {
                headers["Authorization"] = `Bearer ${this.pinataJWT}`;
            } else if (this.pinataApiKey && this.pinataSecretKey) {
                headers["pinata_api_key"] = this.pinataApiKey;
                headers["pinata_secret_api_key"] = this.pinataSecretKey;
            } else {
                throw new Error("Pinata credentials not configured");
            }

            const body = {
                pinataContent: data,
                pinataMetadata: {
                    name: `analysis-${Date.now()}.json`
                }
            };

            const response = await axios.post(url, body, { headers });

            const cid = response.data.IpfsHash;
            console.log(`📦 Uploaded to IPFS via Pinata: ${cid}`);

            return {
                cid,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error("Failed to upload to Pinata:", error);
            console.warn("Falling back to mock upload");
            return this.mockUpload(data);
        }
    }

    /**
     * Simple hash function for mock CID generation
     */
    private simpleHash(str: string): string {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    }
}
