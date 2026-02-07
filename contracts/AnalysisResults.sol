// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./interfaces/IAnalysisResults.sol";

/**
 * @title AnalysisResults
 * @notice Stores security analysis results with IPFS references
 * @dev Supports batch submissions for gas efficiency
 */
contract AnalysisResults is AccessControl, IAnalysisResults {
    bytes32 public constant CERBERUS_ROLE = keccak256("CERBERUS_ROLE");
    bytes32 public constant ARGUS_ROLE = keccak256("ARGUS_ROLE");

    mapping(bytes32 => AnalysisResult) private results;
    mapping(bytes32 => bytes32[]) private packageAnalyses;
    mapping(bytes32 => bytes32) private latestAnalysis;

    uint256 private resultCounter;

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /**
     * @notice Submit a single analysis result
     * @param packageId Package identifier
     * @param threatLevel Threat assessment level
     * @param threatScore Numerical threat score (0-100)
     * @param ipfsCid IPFS CID containing detailed analysis report
     * @return resultId Unique identifier for this analysis
     */
    function submitAnalysis(
        bytes32 packageId,
        ThreatLevel threatLevel,
        uint256 threatScore,
        string calldata ipfsCid
    ) public onlyRole(ARGUS_ROLE) returns (bytes32 resultId) {
        require(packageId != bytes32(0), "Invalid package ID");
        require(threatScore <= 100, "Threat score must be <= 100");
        require(bytes(ipfsCid).length > 0, "IPFS CID cannot be empty");

        resultCounter++;
        resultId = keccak256(abi.encodePacked(packageId, resultCounter, block.timestamp));

        results[resultId] = AnalysisResult({
            packageId: packageId,
            threatLevel: threatLevel,
            threatScore: threatScore,
            ipfsCid: ipfsCid,
            timestamp: block.timestamp,
            analyzedBy: msg.sender,
            exists: true
        });

        packageAnalyses[packageId].push(resultId);
        latestAnalysis[packageId] = resultId;

        emit AnalysisSubmitted(
            resultId,
            packageId,
            threatLevel,
            threatScore,
            ipfsCid,
            msg.sender
        );
    }

    /**
     * @notice Submit multiple analyses in a single transaction (gas optimization)
     * @param packageIds Array of package identifiers
     * @param threatLevels Array of threat levels
     * @param threatScores Array of threat scores
     * @param ipfsCids Array of IPFS CIDs
     * @return resultIds Array of result identifiers
     */
    function submitBatchAnalysis(
        bytes32[] calldata packageIds,
        ThreatLevel[] calldata threatLevels,
        uint256[] calldata threatScores,
        string[] calldata ipfsCids
    ) external onlyRole(ARGUS_ROLE) returns (bytes32[] memory resultIds) {
        require(packageIds.length > 0, "Empty batch");
        require(
            packageIds.length == threatLevels.length &&
            packageIds.length == threatScores.length &&
            packageIds.length == ipfsCids.length,
            "Array length mismatch"
        );

        resultIds = new bytes32[](packageIds.length);

        for (uint256 i = 0; i < packageIds.length; i++) {
            resultIds[i] = submitAnalysis(
                packageIds[i],
                threatLevels[i],
                threatScores[i],
                ipfsCids[i]
            );
        }

        emit BatchAnalysisSubmitted(packageIds.length, msg.sender);
    }

    /**
     * @notice Get analysis result by ID
     * @param resultId Result identifier
     * @return Analysis result struct
     */
    function getAnalysisResult(bytes32 resultId) external view returns (AnalysisResult memory) {
        require(results[resultId].exists, "Result does not exist");
        return results[resultId];
    }

    /**
     * @notice Get the most recent analysis for a package
     * @param packageId Package identifier
     * @return Latest analysis result
     */
    function getLatestAnalysisForPackage(
        bytes32 packageId
    ) external view returns (AnalysisResult memory) {
        bytes32 resultId = latestAnalysis[packageId];
        require(results[resultId].exists, "No analysis found for package");
        return results[resultId];
    }

    /**
     * @notice Get all analysis IDs for a package
     * @param packageId Package identifier
     * @return Array of result IDs
     */
    function getPackageAnalyses(bytes32 packageId) external view returns (bytes32[] memory) {
        return packageAnalyses[packageId];
    }

    /**
     * @notice Get the total number of analyses submitted
     * @return Total count
     */
    function getTotalAnalysisCount() external view returns (uint256) {
        return resultCounter;
    }
}
