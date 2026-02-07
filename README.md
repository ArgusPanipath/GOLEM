# GOLEM - Decentralized Package Analysis System

<div align="center">

**A Security-Focused Blockchain System for Package Analysis on Polygon**

[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-blue)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-Framework-yellow)](https://hardhat.org/)
[![Foundry](https://img.shields.io/badge/Foundry-Tools-red)](https://getfoundry.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

</div>

## 🎯 Overview

GOLEM is a decentralized package analysis system that scans software packages and logs security assessment results to the Polygon blockchain. The system emphasizes security through encrypted key management and gas-optimized batch processing.

### Key Features

- 📦 **Package Registry**: Track package metadata with merkle root verification
- 🔍 **Decentralized Analysis**: Immutable security evaluations stored on Polygon
- **Threat Levels**: SAFE, LOW, MEDIUM, HIGH, CRITICAL classification
- **Content Integrity**: Merkle-root based package verification
- **IPFS Integration**: Detailed reports stored off-chain with on-chain CIDs
- **Governance**: 3-of-5 multisig for critical decision making
- **Batch Processing**: Up to 50 results per transaction (94% gas savings)
- **Security**: Role-based access control (CERBERUS, ARGUS roles)
- **Utilities**: Merkle root computation and encrypted keystore management
- 🔐 **Security First**: Encrypted keystores only, no plain text private keys

## 🏗️ Architecture

```
GOLEM System
├── Smart Contracts (Solidity)
│   ├── PackageRegistry.sol      - Package metadata storage
│   ├── AnalysisResults.sol      - Security analysis results
│   ├── GovernanceMultisig.sol   - 3-of-5 multisig governance
│   └── AuditTrail.sol           - Immutable action log
│
├── Backend Services (TypeScript)
│   ├── BatchWriter.ts           - Buffered blockchain writer
│   ├── WalletManager.ts         - Encrypted keystore handler
│   ├── GasMonitor.ts            - Polygon gas price tracker
│   └── IPFSUploader.ts          - IPFS integration (Pinata)
│
└── Scripts
    ├── generate-keys.sh         - Keystore generation (cast wallet)
    └── deploy.ts                - Contract deployment
```

## 🚀 Quick Start

### Prerequisites

- Node.js v18+
- npm or yarn
- Foundry (for keystore generation)
- Git

### Installation

```bash
# Clone the repository
cd "c:\Users\rutuj\Desktop\ARGUS Blockchain"

# Install dependencies
npm install

# Install Foundry (if not already installed)
# Windows: Download from https://getfoundry.sh/
# Linux/Mac: curl -L https://foundry.paradigm.xyz | bash && foundryup
```

### Generate Encrypted Keystores

```bash
# Generate 3 encrypted keystores (Deployer, Cerberus, Argus)
npm run generate-keys

# This will create:
# - ./secrets/deployer.json
# - ./secrets/cerberus.json
# - ./secrets/argus.json
```

### Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env and add:
# 1. DECRYPT_PWD - Your keystore password
# 2. POLYGON_MUMBAI_RPC - RPC endpoint URL
# 3. POLYGONSCAN_API_KEY - For contract verification
# 4. PINATA credentials - For IPFS uploads
```

### Compile Contracts

```bash
# Compile with Hardhat
npm run compile

# Or with Foundry
forge build
```

### Run Tests

```bash
# Run Hardhat tests
npm test

# With gas reporting
REPORT_GAS=true npm test

# With coverage
npx hardhat coverage
```

### Deploy Contracts

```bash
# Deploy to Polygon Mumbai testnet
npx hardhat run scripts/deploy.ts --network polygonMumbai

# Deploy to Polygon mainnet
npx hardhat run scripts/deploy.ts --network polygon

# Update .env with deployed contract addresses
```

## 📚 Usage

### 1. Register a Package (Cerberus Role)

```typescript
import { ethers } from "ethers";
import { WalletManager } from "./services/WalletManager";

const rpcUrl = process.env.POLYGON_MUMBAI_RPC!;
const walletManager = new WalletManager(rpcUrl);
const cerberusWallet = await walletManager.loadWallet("./secrets/cerberus.json");

const packageRegistry = new ethers.Contract(
    process.env.PACKAGE_REGISTRY_ADDRESS!,
    PackageRegistryABI,
    cerberusWallet
);

const tx = await packageRegistry.registerPackage(
    "express",
    "4.18.0",
    "0x1234..." // merkle root
);
await tx.wait();
```

### 2. Submit Analysis Results (BatchWriter)

```typescript
import { createBatchWriter } from "./services/BatchWriter";
import { RiskLevel } from "./services/types";

// Initialize BatchWriter
const batchWriter = await createBatchWriter();

// Add analysis results (automatically uploads to IPFS)
await batchWriter.addResult({
    packageId: "0xabc...",
    riskLevel: RiskLevel.MEDIUM,
    riskScore: 65,
    rawData: {
        vulnerabilities: [...],
        dependencies: [...],
        // ... detailed analysis data
    }
});

// BatchWriter will automatically flush when:
// - Buffer reaches 50 items, OR
// - 5 minutes have passed
// - Only if gas price < 300 gwei

// Manual flush
await batchWriter.flush();

// Graceful shutdown
await batchWriter.shutdown();
```

### 3. Governance Actions (Multisig)

```typescript
// Submit a governance proposal
const multisig = new ethers.Contract(
    process.env.GOVERNANCE_MULTISIG_ADDRESS!,
    MultisigABI,
    signer1
);

// Propose granting a new role
const data = packageRegistry.interface.encodeFunctionData("grantRole", [
    CERBERUS_ROLE,
    "0xNewAddress..."
]);

const tx = await multisig.submitTransaction(
    packageRegistryAddress,
    0,
    data
);

// Get 3 confirmations from different signers
await multisig.connect(signer1).confirmTransaction(txId);
await multisig.connect(signer2).confirmTransaction(txId);
await multisig.connect(signer3).confirmTransaction(txId);

// Execute
await multisig.executeTransaction(txId);
```

## 🔒 Security

### Key Management

- **Encrypted Keystores Only**: All private keys are stored in Foundry `cast wallet` encrypted JSON format
- **Password from Environment**: Decryption password (`DECRYPT_PWD`) must be set in `.env`
- **No Plain Text Keys**: The codebase never handles or logs plain text private keys
- **Git Protection**: `.gitignore` excludes `secrets/`, `.env`, and all keystore files

### Role-Based Access Control

- **CERBERUS_ROLE**: Can register and update packages in PackageRegistry
- **ARGUS_ROLE**: Can submit analysis results to AnalysisResults
- **ADMIN_ROLE**: Can grant/revoke roles (via multisig governance)

### Gas Optimization

- **Batch Processing**: Submit up to 50 analyses in a single transaction
- **Gas Monitoring**: Pauses submissions when gas > 300 gwei
- **Dynamic Pricing**: Fetches real-time gas prices from Polygon Gas Station

## 📁 Project Structure

```
ARGUS Blockchain/
├── contracts/                  # Solidity smart contracts
│   ├── interfaces/            # Contract interfaces
│   ├── PackageRegistry.sol
│   ├── AnalysisResults.sol
│   ├── GovernanceMultisig.sol
│   └── AuditTrail.sol
├── scripts/                   # Deployment and utility scripts
│   ├── generate-keys.sh      # Keystore generation
│   └── deploy.ts             # Contract deployment
├── services/                  # Backend TypeScript services
│   ├── BatchWriter.ts        # Batch processing engine
│   ├── WalletManager.ts      # Keystore management
│   ├── GasMonitor.ts         # Gas price monitoring
│   ├── IPFSUploader.ts       # IPFS integration
│   └── types.ts              # TypeScript types
├── test/                      # Test files
├── deployments/               # Deployment artifacts
├── secrets/                   # Encrypted keystores (gitignored)
├── .env                       # Environment config (gitignored)
├── hardhat.config.ts         # Hardhat configuration
├── foundry.toml              # Foundry configuration
└── package.json              # Dependencies
```

## 🧪 Testing

```bash
# Unit tests
npm test

# Specific test file
npx hardhat test test/PackageRegistry.test.ts

# Gas reporting
REPORT_GAS=true npm test

# Coverage
npx hardhat coverage
```

## 🛠️ Development

### Adding New Features

1. Write smart contract in `contracts/`
2. Add interface in `contracts/interfaces/`
3. Update deployment script in `scripts/deploy.ts`
4. Create TypeScript service in `services/`
5. Add tests in `test/`
6. Update documentation

### Code Quality

```bash
# Lint TypeScript
npm run lint

# Format code
npm run format

# Check Solidity
forge fmt --check
```

## 📊 Gas Estimates

| Function | Gas Usage | Notes |
|----------|-----------|-------|
| `registerPackage` | ~80,000 | Single package registration |
| `submitAnalysis` | ~90,000 | Single analysis submission |
| `submitBatchAnalysis(50)` | ~1,200,000 | Batch of 50 analyses |
| `multisig.executeTransaction` | ~60,000 | Execute approved action |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
- Open an issue on GitHub
- Contact the ARGUS team

## ⚠️ Important Notes

### Before Mainnet Deployment

- [ ] Complete security audit of all smart contracts
- [ ] Test extensively on Mumbai testnet
- [ ] Verify all contracts on Polygonscan
- [ ] Set up monitoring and alerting
- [ ] Prepare emergency response procedures
- [ ] Document operational procedures
- [ ] Set up proper multisig signers (5 trusted parties)

### Security Checklist

- [ ] Never commit `.env` file
- [ ] Never commit `secrets/` directory
- [ ] Use strong passwords for keystores
- [ ] Backup keystores securely offline
- [ ] Test keystore decryption before deployment
- [ ] Verify contract addresses before transactions
- [ ] Use hardware wallets for mainnet governance keys

---

Built with 🔐 by the ARGUS Team
