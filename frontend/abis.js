const PackageRegistryABI = [
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "name",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "version",
        "type": "string"
      },
      {
        "internalType": "bytes32",
        "name": "merkleRoot",
        "type": "bytes32"
      }
    ],
    "name": "registerPackage",
    "outputs": [
      {
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "name",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "version",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "bytes32",
        "name": "merkleRoot",
        "type": "bytes32"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "registeredBy",
        "type": "address"
      }
    ],
    "name": "PackageRegistered",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      }
    ],
    "name": "getPackage",
    "outputs": [
      {
        "components": [
          {
            "internalType": "string",
            "name": "name",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "version",
            "type": "string"
          },
          {
            "internalType": "bytes32",
            "name": "merkleRoot",
            "type": "bytes32"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "registeredBy",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "exists",
            "type": "bool"
          }
        ],
        "internalType": "struct IPackageRegistry.PackageMetadata",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

const AnalysisResultsABI = [
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      },
      {
        "internalType": "enum IAnalysisResults.ThreatLevel",
        "name": "threatLevel",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "threatScore",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "ipfsCid",
        "type": "string"
      }
    ],
    "name": "submitAnalysis",
    "outputs": [
      {
        "internalType": "bytes32",
        "name": "resultId",
        "type": "bytes32"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "resultId",
        "type": "bytes32"
      },
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "enum IAnalysisResults.ThreatLevel",
        "name": "threatLevel",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "threatScore",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "ipfsCid",
        "type": "string"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "analyzedBy",
        "type": "address"
      }
    ],
    "name": "AnalysisSubmitted",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "packageId",
        "type": "bytes32"
      }
    ],
    "name": "getLatestAnalysisForPackage",
    "outputs": [
      {
        "components": [
          {
            "internalType": "bytes32",
            "name": "packageId",
            "type": "bytes32"
          },
          {
            "internalType": "enum IAnalysisResults.ThreatLevel",
            "name": "threatLevel",
            "type": "uint8"
          },
          {
            "internalType": "uint256",
            "name": "threatScore",
            "type": "uint256"
          },
          {
            "internalType": "string",
            "name": "ipfsCid",
            "type": "string"
          },
          {
            "internalType": "uint256",
            "name": "timestamp",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "analyzedBy",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "exists",
            "type": "bool"
          }
        ],
        "internalType": "struct IAnalysisResults.AnalysisResult",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

const ContractAddresses = {
    // Replace these with your actual deployed addresses from .env or console output
    packageRegistry: "0x4A1578B25434CFF4b92FE029317AA02A5cd2bD01",
    analysisResults: "0x4BEEf6AAa76bb71c6107c0EF22033a64c579d22C"
};
