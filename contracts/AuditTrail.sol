// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AuditTrail
 * @notice Immutable append-only log of all system actions
 * @dev Provides comprehensive audit trail with filtering capabilities
 */
contract AuditTrail is AccessControl {
    bytes32 public constant AUTHORIZED_LOGGER = keccak256("AUTHORIZED_LOGGER");

    enum ActionType {
        PACKAGE_REGISTERED,
        PACKAGE_UPDATED,
        ANALYSIS_SUBMITTED,
        BATCH_ANALYSIS_SUBMITTED,
        MULTISIG_TRANSACTION_SUBMITTED,
        MULTISIG_TRANSACTION_EXECUTED,
        ROLE_GRANTED,
        ROLE_REVOKED,
        SYSTEM_PAUSED,
        SYSTEM_UNPAUSED,
        OTHER
    }

    struct AuditEntry {
        uint256 id;
        ActionType actionType;
        address actor;
        bytes32 targetId;
        string description;
        uint256 timestamp;
        bytes metadata;
    }

    AuditEntry[] private entries;
    mapping(address => uint256[]) private entriesByActor;
    mapping(ActionType => uint256[]) private entriesByType;
    mapping(bytes32 => uint256[]) private entriesByTarget;

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(AUTHORIZED_LOGGER, admin);
    }

    event AuditEntryAdded(
        uint256 indexed entryId,
        ActionType indexed actionType,
        address indexed actor,
        bytes32 targetId,
        string description,
        uint256 timestamp
    );

    /**
     * @notice Log a new audit entry
     * @param actionType Type of action performed
     * @param targetId Identifier of the target (packageId, txId, etc.)
     * @param description Human-readable description
     * @param metadata Additional data (ABI-encoded)
     */
    function logAction(
        ActionType actionType,
        bytes32 targetId,
        string calldata description,
        bytes calldata metadata
    ) external onlyRole(AUTHORIZED_LOGGER) returns (uint256 entryId) {
        entryId = entries.length;

        AuditEntry memory entry = AuditEntry({
            id: entryId,
            actionType: actionType,
            actor: msg.sender,
            targetId: targetId,
            description: description,
            timestamp: block.timestamp,
            metadata: metadata
        });

        entries.push(entry);
        entriesByActor[msg.sender].push(entryId);
        entriesByType[actionType].push(entryId);
        
        if (targetId != bytes32(0)) {
            entriesByTarget[targetId].push(entryId);
        }

        emit AuditEntryAdded(
            entryId,
            actionType,
            msg.sender,
            targetId,
            description,
            block.timestamp
        );
    }

    /**
     * @notice Get a specific audit entry
     * @param entryId Entry identifier
     * @return Audit entry struct
     */
    function getEntry(uint256 entryId) external view returns (AuditEntry memory) {
        require(entryId < entries.length, "Entry does not exist");
        return entries[entryId];
    }

    /**
     * @notice Get all entries by actor
     * @param actor Address of the actor
     * @return Array of entry IDs
     */
    function getEntriesByActor(address actor) external view returns (uint256[] memory) {
        return entriesByActor[actor];
    }

    /**
     * @notice Get all entries by action type
     * @param actionType Type of action
     * @return Array of entry IDs
     */
    function getEntriesByType(ActionType actionType) external view returns (uint256[] memory) {
        return entriesByType[actionType];
    }

    /**
     * @notice Get all entries for a specific target
     * @param targetId Target identifier
     * @return Array of entry IDs
     */
    function getEntriesByTarget(bytes32 targetId) external view returns (uint256[] memory) {
        return entriesByTarget[targetId];
    }

    /**
     * @notice Get total number of audit entries
     * @return Total count
     */
    function getTotalEntries() external view returns (uint256) {
        return entries.length;
    }

    /**
     * @notice Get a range of entries (for pagination)
     * @param startIndex Starting index
     * @param count Number of entries to retrieve
     * @return Array of audit entries
     */
    function getEntriesRange(
        uint256 startIndex,
        uint256 count
    ) external view returns (AuditEntry[] memory) {
        require(startIndex < entries.length, "Start index out of bounds");
        
        uint256 endIndex = startIndex + count;
        if (endIndex > entries.length) {
            endIndex = entries.length;
        }
        
        uint256 resultCount = endIndex - startIndex;
        AuditEntry[] memory result = new AuditEntry[](resultCount);
        
        for (uint256 i = 0; i < resultCount; i++) {
            result[i] = entries[startIndex + i];
        }
        
        return result;
    }

    /**
     * @notice Get the most recent N entries
     * @param count Number of recent entries
     * @return Array of audit entries
     */
    function getRecentEntries(uint256 count) external view returns (AuditEntry[] memory) {
        uint256 totalEntries = entries.length;
        if (count > totalEntries) {
            count = totalEntries;
        }
        
        AuditEntry[] memory result = new AuditEntry[](count);
        uint256 startIndex = totalEntries - count;
        
        for (uint256 i = 0; i < count; i++) {
            result[i] = entries[startIndex + i];
        }
        
        return result;
    }
}
