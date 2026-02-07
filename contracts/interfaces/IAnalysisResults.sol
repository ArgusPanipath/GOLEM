// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IAnalysisResults {
    enum ThreatLevel {
        SAFE,
        LOW,
        MEDIUM,
        HIGH,
        CRITICAL
    }

    struct AnalysisResult {
        bytes32 packageId;
        ThreatLevel threatLevel;
        uint256 threatScore;
        string ipfsCid;
        uint256 timestamp;
        address analyzedBy;
        bool exists;
    }

    event AnalysisSubmitted(
        bytes32 indexed resultId,
        bytes32 indexed packageId,
        ThreatLevel threatLevel,
        uint256 threatScore,
        string ipfsCid,
        address indexed analyzedBy
    );

    event BatchAnalysisSubmitted(
        uint256 count,
        address indexed submittedBy
    );

    function submitAnalysis(
        bytes32 packageId,
        ThreatLevel threatLevel,
        uint256 threatScore,
        string calldata ipfsCid
    ) external returns (bytes32 resultId);

    function submitBatchAnalysis(
        bytes32[] calldata packageIds,
        ThreatLevel[] calldata threatLevels,
        uint256[] calldata threatScores,
        string[] calldata ipfsCids
    ) external returns (bytes32[] memory resultIds);

    function getAnalysisResult(bytes32 resultId) external view returns (AnalysisResult memory);

    function getLatestAnalysisForPackage(bytes32 packageId) external view returns (AnalysisResult memory);
}
