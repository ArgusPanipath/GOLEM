# ARGUS Schema - Security Analysis Submission

This document defines the data format and validation rules for submitting security analysis results for packages in the ARGUS Blockchain system.

## TypeScript Interface

```typescript
export enum ThreatLevel {
    SAFE = 0,
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3,
    CRITICAL = 4
}

export interface ArgusAnalysisSubmission {
    // Required fields (Either packageId OR name+version must be provided)
    packageId?: string;               // 0x + 64 hex characters (from PackageRegistry)
    
    // Automatic Linkage (New Support)
    // If packageId is missing, it will be automatically calculated using:
    // keccak256(packageName + packageVersion)
    packageName?: string;            // Technical name (e.g., "golem-core-npm")
    packageVersion?: string;         // Semantic version (e.g., "1.0.4")

    threatLevel: ThreatLevel;        // Numerical enum value (0-4)
    threatScore: number;             // 0-100 numerical representation
    ipfsCid: string;                 // IPFS CID of the full analysis report
}

export interface ArgusRequest {
    data: ArgusAnalysisSubmission;
    signature: string;               // Wallet signature
    signerAddress: string;           // Wallet address with ARGUS_ROLE
    timestamp: number;               // Milliseconds
    nonce: string;                   // UUID to prevent replay attacks
}
```

## JSON Schema (Draft 7)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "ARGUS Analysis Submission",
  "type": "object",
  "required": ["packageId", "threatLevel", "threatScore", "ipfsCid"],
  "properties": {
    "packageId": { "type": "string", "pattern": "^0x[0-9a-fA-F]{64}$" },
    "threatLevel": { "type": "integer", "minimum": 0, "maximum": 4 },
    "threatScore": { "type": "integer", "minimum": 0, "maximum": 100 },
    "ipfsCid": { "type": "string", "minLength": 1 },
    "packageName": { "type": "string" },
    "packageVersion": { "type": "string" }
  }
}
```

## Validation Rules
1. **Package Existence**: The `packageId` must exist in the `PackageRegistry`.
2. **Threat Score**: Must be between 0 and 100.
3. **IPFS CID**: Must be a non-empty string referencing the stored report.
4. **Role Check**: Requests must be signed by an address granted `ARGUS_ROLE`.
