// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./interfaces/IPackageRegistry.sol";

/**
 * @title PackageRegistry
 * @notice Stores package metadata with role-based access control
 * @dev Only CERBERUS and ARGUS roles can register/update packages
 */
contract PackageRegistry is AccessControl, IPackageRegistry {
    bytes32 public constant CERBERUS_ROLE = keccak256("CERBERUS_ROLE");
    bytes32 public constant ARGUS_ROLE = keccak256("ARGUS_ROLE");

    mapping(bytes32 => PackageMetadata) private packages;
    mapping(string => mapping(string => bytes32)) private packageByNameVersion;

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /**
     * @notice Register a new package with metadata
     * @param name Package name
     * @param version Package version
     * @param merkleRoot Merkle root of package contents
     * @return packageId Unique identifier for the package
     */
    function registerPackage(
        string calldata name,
        string calldata version,
        bytes32 merkleRoot
    ) external onlyRole(CERBERUS_ROLE) returns (bytes32 packageId) {
        require(bytes(name).length > 0, "Package name cannot be empty");
        require(bytes(version).length > 0, "Package version cannot be empty");
        require(merkleRoot != bytes32(0), "Merkle root cannot be zero");

        packageId = keccak256(abi.encodePacked(name, version));
        require(!packages[packageId].exists, "Package already registered");

        packages[packageId] = PackageMetadata({
            name: name,
            version: version,
            merkleRoot: merkleRoot,
            timestamp: block.timestamp,
            registeredBy: msg.sender,
            exists: true
        });

        packageByNameVersion[name][version] = packageId;

        emit PackageRegistered(packageId, name, version, merkleRoot, msg.sender);
    }

    /**
     * @notice Update an existing package's metadata
     * @param packageId Package identifier
     * @param version New version
     * @param merkleRoot New merkle root
     */
    function updatePackage(
        bytes32 packageId,
        string calldata version,
        bytes32 merkleRoot
    ) external onlyRole(CERBERUS_ROLE) {
        require(packages[packageId].exists, "Package does not exist");
        require(bytes(version).length > 0, "Version cannot be empty");
        require(merkleRoot != bytes32(0), "Merkle root cannot be zero");

        packages[packageId].version = version;
        packages[packageId].merkleRoot = merkleRoot;
        packages[packageId].timestamp = block.timestamp;

        emit PackageUpdated(packageId, version, merkleRoot, msg.sender);
    }

    /**
     * @notice Get package metadata
     * @param packageId Package identifier
     * @return Package metadata struct
     */
    function getPackage(bytes32 packageId) external view returns (PackageMetadata memory) {
        require(packages[packageId].exists, "Package does not exist");
        return packages[packageId];
    }

    /**
     * @notice Check if a package exists
     * @param packageId Package identifier
     * @return true if package exists
     */
    function packageExists(bytes32 packageId) external view returns (bool) {
        return packages[packageId].exists;
    }

    /**
     * @notice Get package ID by name and version
     * @param name Package name
     * @param version Package version
     * @return packageId Package identifier
     */
    function getPackageIdByNameVersion(
        string calldata name,
        string calldata version
    ) external view returns (bytes32) {
        bytes32 packageId = packageByNameVersion[name][version];
        require(packages[packageId].exists, "Package does not exist");
        return packageId;
    }
}
