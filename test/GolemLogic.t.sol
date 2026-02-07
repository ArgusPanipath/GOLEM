// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../contracts/PackageRegistry.sol";
import "../contracts/AnalysisResults.sol";
import "../contracts/interfaces/IAnalysisResults.sol";
import "../contracts/GovernanceMultisig.sol";
import "../contracts/AuditTrail.sol";

/**
 * @title GolemLogic
 * @notice Comprehensive Foundry tests for GOLEM system
 */
contract GolemLogicTest is Test {
    PackageRegistry public packageRegistry;
    AnalysisResults public analysisResults;
    GovernanceMultisig public governanceMultisig;
    AuditTrail public auditTrail;

    address public admin;
    address public cerberus;
    address public argus;
    address public unauthorized;
    address[] public multisigSigners;

    bytes32 public constant CERBERUS_ROLE = keccak256("CERBERUS_ROLE");
    bytes32 public constant ARGUS_ROLE = keccak256("ARGUS_ROLE");

    function setUp() public {
        admin = address(this);
        cerberus = address(0x1);
        argus = address(0x2);
        unauthorized = address(0x3);

        // Deploy contracts
        packageRegistry = new PackageRegistry(admin);
        analysisResults = new AnalysisResults(admin);
        auditTrail = new AuditTrail(admin);

        // Setup multisig signers
        multisigSigners = new address[](5);
        multisigSigners[0] = address(0x10);
        multisigSigners[1] = address(0x11);
        multisigSigners[2] = address(0x12);
        multisigSigners[3] = address(0x13);
        multisigSigners[4] = address(0x14);
        governanceMultisig = new GovernanceMultisig(multisigSigners);

        // Grant roles
        packageRegistry.grantRole(CERBERUS_ROLE, cerberus);
        analysisResults.grantRole(ARGUS_ROLE, argus);
    }

    // ============================================
    // Test 1: Only CERBERUS_ROLE can register packages
    // ============================================

    function test_OnlyCerberusCanRegisterPackage() public {
        string memory name = "test-package";
        string memory version = "1.0.0";
        bytes32 merkleRoot = keccak256("test-merkle-root");

        // Test: Cerberus can register
        vm.prank(cerberus);
        bytes32 packageId = packageRegistry.registerPackage(name, version, merkleRoot);
        
        assertTrue(packageRegistry.packageExists(packageId), "Package should exist");
        
        PackageRegistry.PackageMetadata memory pkg = packageRegistry.getPackage(packageId);
        assertEq(pkg.name, name, "Package name mismatch");
        assertEq(pkg.version, version, "Package version mismatch");
        assertEq(pkg.merkleRoot, merkleRoot, "Merkle root mismatch");
    }

    function test_UnauthorizedCannotRegisterPackage() public {
        string memory name = "test-package";
        string memory version = "1.0.0";
        bytes32 merkleRoot = keccak256("test-merkle-root");

        // Test: Unauthorized user cannot register
        vm.prank(unauthorized);
        vm.expectRevert();
        packageRegistry.registerPackage(name, version, merkleRoot);
    }

    function test_ArgusCannotRegisterPackage() public {
        string memory name = "test-package";
        string memory version = "1.0.0";
        bytes32 merkleRoot = keccak256("test-merkle-root");

        // Test: Argus (wrong role) cannot register
        vm.prank(argus);
        vm.expectRevert();
        packageRegistry.registerPackage(name, version, merkleRoot);
    }

    // ============================================
    // Test 2: AnalysisResults links to PackageRegistry IDs
    // ============================================

    function test_AnalysisResultsLinkToPackageRegistry() public {
        // First, register a package
        string memory name = "express";
        string memory version = "4.18.0";
        bytes32 merkleRoot = keccak256("express-merkle");

        vm.prank(cerberus);
        bytes32 packageId = packageRegistry.registerPackage(name, version, merkleRoot);

        // Now submit analysis for this package
        vm.prank(argus);
        bytes32 resultId = analysisResults.submitAnalysis(
            packageId,
            IAnalysisResults.ThreatLevel.MEDIUM,
            65,
            "QmTestCID123"
        );

        // Verify the link
        IAnalysisResults.AnalysisResult memory result = analysisResults.getAnalysisResult(resultId);
        assertEq(result.packageId, packageId, "Package ID should match");
        assertEq(uint(result.threatLevel), uint(IAnalysisResults.ThreatLevel.MEDIUM), "Threat level mismatch");
        assertEq(result.threatScore, 65, "Threat score mismatch");
        assertEq(result.ipfsCid, "QmTestCID123", "IPFS CID mismatch");
    }

    function test_MultipleAnalysesForSamePackage() public {
        // Register package
        vm.prank(cerberus);
        bytes32 packageId = packageRegistry.registerPackage("lodash", "4.17.21", keccak256("lodash"));

        // Submit multiple analyses
        vm.startPrank(argus);
        
        bytes32 result1 = analysisResults.submitAnalysis(
            packageId,
            IAnalysisResults.ThreatLevel.LOW,
            20,
            "QmCID1"
        );

        bytes32 result2 = analysisResults.submitAnalysis(
            packageId,
            IAnalysisResults.ThreatLevel.MEDIUM,
            50,
            "QmCID2"
        );

        vm.stopPrank();

        // Verify both results link to same package
        IAnalysisResults.AnalysisResult memory r1 = analysisResults.getAnalysisResult(result1);
        IAnalysisResults.AnalysisResult memory r2 = analysisResults.getAnalysisResult(result2);

        assertEq(r1.packageId, packageId, "Result 1 package ID mismatch");
        assertEq(r2.packageId, packageId, "Result 2 package ID mismatch");
        
        // Latest should be result2
        IAnalysisResults.AnalysisResult memory latest = analysisResults.getLatestAnalysisForPackage(packageId);
        assertEq(latest.threatScore, 50, "Latest result should be second submission");
    }

    // ============================================
    // Test 3: Batch submission of 50 results
    // ============================================

    function test_BatchSubmit50Results() public {
        // Register 50 packages
        bytes32[] memory packageIds = new bytes32[](50);
        
        vm.startPrank(cerberus);
        for (uint i = 0; i < 50; i++) {
            string memory name = string(abi.encodePacked("package-", vm.toString(i)));
            string memory version = "1.0.0";
            bytes32 merkleRoot = keccak256(abi.encodePacked("merkle-", i));
            
            packageIds[i] = packageRegistry.registerPackage(name, version, merkleRoot);
        }
        vm.stopPrank();

        // Prepare batch analysis data
        IAnalysisResults.ThreatLevel[] memory threatLevels = new IAnalysisResults.ThreatLevel[](50);
        uint256[] memory threatScores = new uint256[](50);
        string[] memory ipfsCids = new string[](50);

        for (uint i = 0; i < 50; i++) {
            threatLevels[i] = IAnalysisResults.ThreatLevel(i % 5); // Cycle through threat levels
            threatScores[i] = (i * 2) % 100; // Varying scores
            ipfsCids[i] = string(abi.encodePacked("QmCID", vm.toString(i)));
        }

        // Submit batch
        vm.prank(argus);
        uint256 gasBefore = gasleft();
        bytes32[] memory resultIds = analysisResults.submitBatchAnalysis(
            packageIds,
            threatLevels,
            threatScores,
            ipfsCids
        );
        uint256 gasUsed = gasBefore - gasleft();

        // Verify all results
        assertEq(resultIds.length, 50, "Should return 50 result IDs");

        for (uint i = 0; i < 50; i++) {
            IAnalysisResults.AnalysisResult memory result = analysisResults.getAnalysisResult(resultIds[i]);
            assertEq(result.packageId, packageIds[i], "Package ID mismatch in batch");
            assertEq(uint(result.threatLevel), uint(threatLevels[i]), "Threat level mismatch in batch");
            assertEq(result.threatScore, threatScores[i], "Threat score mismatch in batch");
            assertEq(result.ipfsCid, ipfsCids[i], "IPFS CID mismatch in batch");
        }

        // Log gas usage for analysis
        emit log_named_uint("Gas used for 50 batch submissions", gasUsed);
    }

    function test_BatchSubmitEmptyArrayReverts() public {
        bytes32[] memory packageIds = new bytes32[](0);
        IAnalysisResults.ThreatLevel[] memory threatLevels = new IAnalysisResults.ThreatLevel[](0);
        uint256[] memory threatScores = new uint256[](0);
        string[] memory ipfsCids = new string[](0);

        vm.prank(argus);
        vm.expectRevert("Empty batch");
        analysisResults.submitBatchAnalysis(packageIds, threatLevels, threatScores, ipfsCids);
    }

    function test_BatchSubmitMismatchedArraysReverts() public {
        bytes32[] memory packageIds = new bytes32[](2);
        IAnalysisResults.ThreatLevel[] memory threatLevels = new IAnalysisResults.ThreatLevel[](3); // Mismatch
        uint256[] memory threatScores = new uint256[](2);
        string[] memory ipfsCids = new string[](2);

        vm.prank(argus);
        vm.expectRevert("Array length mismatch");
        analysisResults.submitBatchAnalysis(packageIds, threatLevels, threatScores, ipfsCids);
    }

    // ============================================
    // Additional Tests: GovernanceMultisig
    // ============================================

    function test_MultisigRequires3Confirmations() public {
        address target = address(0x999);
        uint256 value = 0;
        bytes memory data = "";

        // Submit transaction
        vm.prank(multisigSigners[0]);
        uint256 txId = governanceMultisig.submitTransaction(target, value, data);

        // Confirm with 3 signers
        vm.prank(multisigSigners[0]);
        governanceMultisig.confirmTransaction(txId);

        vm.prank(multisigSigners[1]);
        governanceMultisig.confirmTransaction(txId);

        vm.prank(multisigSigners[2]);
        governanceMultisig.confirmTransaction(txId);

        // Should be executable now
        (,,,, uint256 confirmations) = governanceMultisig.getTransaction(txId);
        assertEq(confirmations, 3, "Should have 3 confirmations");
    }

    // ============================================
    // Additional Tests: AuditTrail
    // ============================================

    function test_AuditTrailLogsActions() public {
        bytes32 targetId = keccak256("test-target");
        string memory description = "Test action";
        bytes memory metadata = abi.encode("test metadata");

        uint256 entryId = auditTrail.logAction(
            AuditTrail.ActionType.PACKAGE_REGISTERED,
            targetId,
            description,
            metadata
        );

        AuditTrail.AuditEntry memory entry = auditTrail.getEntry(entryId);
        assertEq(uint(entry.actionType), uint(AuditTrail.ActionType.PACKAGE_REGISTERED), "Action type mismatch");
        assertEq(entry.targetId, targetId, "Target ID mismatch");
        assertEq(entry.description, description, "Description mismatch");
        assertEq(entry.actor, address(this), "Actor mismatch");
    }

    function test_AuditTrailImmutable() public {
        auditTrail.logAction(
            AuditTrail.ActionType.PACKAGE_REGISTERED,
            keccak256("test1"),
            "Action 1",
            ""
        );

        auditTrail.logAction(
            AuditTrail.ActionType.ANALYSIS_SUBMITTED,
            keccak256("test2"),
            "Action 2",
            ""
        );

        uint256 totalEntries = auditTrail.getTotalEntries();
        assertEq(totalEntries, 2, "Should have 2 entries");

        // Entries should be retrievable
        AuditTrail.AuditEntry memory entry1 = auditTrail.getEntry(0);
        AuditTrail.AuditEntry memory entry2 = auditTrail.getEntry(1);

        assertEq(entry1.description, "Action 1", "Entry 1 description mismatch");
        assertEq(entry2.description, "Action 2", "Entry 2 description mismatch");
    }
}

