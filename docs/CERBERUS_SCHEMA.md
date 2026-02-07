# CERBERUS Schema - Package Registration

This document defines the data format and validation rules for registering packages in the ARGUS Blockchain system.

## TypeScript Interface

```typescript
export interface CerberusPackageRegistration {
    // Required fields (Match PackageRegistry.sol)
    name: string;                    // Package name with suffix (e.g., "golem-core-npm")
    version: string;                 // Semantic version (e.g., "1.0.4")
    merkleRoot: string;              // 0x + 64 hex characters (Package content hash)
    
    // Naming Convention (Example 6 in Demo)
    // For "lodash" on npm -> name: "lodash-npm"
    // For "django" on pypi -> name: "django-pypi"
    
    // Optional metadata for indexing/display
    package_name?: string;           // Same as 'name' (for backward compatibility)
    code_segments?: any[];           // List of analyzed code blocks
    ecosystem?: 'npm' | 'pypi' | 'maven' | 'crates' | 'rubygems' | 'nuget';
    sourceUrl?: string;              // URL where package was found
    discoveredAt?: number;           // Unix timestamp (seconds)
    description?: string;            // Brief description
    author?: string;                 // Package maintainer/author
    license?: string;                // e.g., "MIT", "Apache-2.0"
}

export interface CerberusRequest {
    data: CerberusPackageRegistration;
    signature: string;               // EIP-712 or standard personal sign
    signerAddress: string;           // Wallet address with CERBERUS_ROLE
    timestamp: number;               // Milliseconds
    nonce: string;                   // UUID to prevent replay attacks
}
```

## JSON Schema (Draft 7)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "CERBERUS Package Registration",
  "type": "object",
  "required": ["name", "version", "merkleRoot"],
  "properties": {
    "name": { "type": "string", "minLength": 1 },
    "version": { "type": "string", "pattern": "^[0-9]+\\.[0-9]+\\.[0-9]+.*$" },
    "merkleRoot": { "type": "string", "pattern": "^0x[0-9a-fA-F]{64}$" },
    "ecosystem": { "enum": ["npm", "pypi", "maven", "crates", "rubygems", "nuget"] },
    "sourceUrl": { "type": "string", "format": "uri" },
    "discoveredAt": { "type": "integer", "minimum": 0 }
  }
}
```

## Validation Rules
1. **Name/Version Unique**: The combination of `name` and `version` must be unique in the `PackageRegistry`.
2. **Merkle Root**: Must be a valid 32-byte hex string.
3. **Role Check**: Requests must be signed by an address granted `CERBERUS_ROLE`.
