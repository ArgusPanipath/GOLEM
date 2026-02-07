// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IPackageRegistry {
    struct PackageMetadata {
        string name;
        string version;
        bytes32 merkleRoot;
        uint256 timestamp;
        address registeredBy;
        bool exists;
    }

    event PackageRegistered(
        bytes32 indexed packageId,
        string name,
        string version,
        bytes32 merkleRoot,
        address indexed registeredBy
    );

    event PackageUpdated(
        bytes32 indexed packageId,
        string version,
        bytes32 merkleRoot,
        address indexed updatedBy
    );

    function registerPackage(
        string calldata name,
        string calldata version,
        bytes32 merkleRoot
    ) external returns (bytes32 packageId);

    function updatePackage(
        bytes32 packageId,
        string calldata version,
        bytes32 merkleRoot
    ) external;

    function getPackage(bytes32 packageId) external view returns (PackageMetadata memory);

    function packageExists(bytes32 packageId) external view returns (bool);

    function getPackageIdByNameVersion(
        string calldata name,
        string calldata version
    ) external view returns (bytes32);
}
