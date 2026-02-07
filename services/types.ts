export interface AnalysisResult {
    packageId?: string;              // Optional if name/version provided
    packageName?: string;            // For automatic ID calculation
    packageVersion?: string;         // For automatic ID calculation
    threatLevel: ThreatLevel;
    threatScore: number;
    rawData: any;
    timestamp: number;
}

export enum ThreatLevel {
    SAFE = 0,
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3,
    CRITICAL = 4
}

export interface BatchConfig {
    batchSize: number;
    batchTimeoutMs: number;
    gasPriceThresholdGwei: number;
}

export interface GasPrice {
    safeLow: number;
    standard: number;
    fast: number;
    fastest: number;
    blockTime: number;
    blockNumber: number;
}

export interface IPFSUploadResult {
    cid: string;
    timestamp: number;
}

export interface DeployedContracts {
    packageRegistry: string;
    analysisResults: string;
    governanceMultisig: string;
    auditTrail: string;
    network: string;
    deploymentTimestamp: number;
}

export interface CerberusPackageRegistration {
    name: string;                    // Package name with suffix (e.g., "golem-core-npm")
    version: string;                 // Semantic version (e.g., "1.0.4")
    merkleRoot: string;              // 0x + 64 hex characters
    package_name?: string;           // Optional match for 'name'
    code_segments?: any[];           // Analysis metadata
    ecosystem?: string;              // e.g., 'npm', 'pypi'
    sourceUrl?: string;
    discoveredAt?: number;
}
