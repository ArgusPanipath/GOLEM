// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title GovernanceMultisig
 * @notice 3-of-5 multisig for critical admin actions
 * @dev Supports transaction proposals, confirmations, and execution
 */
contract GovernanceMultisig {
    uint256 public constant REQUIRED_CONFIRMATIONS = 3;
    uint256 public constant MAX_SIGNERS = 5;

    struct Transaction {
        address to;
        uint256 value;
        bytes data;
        bool executed;
        uint256 confirmations;
        mapping(address => bool) isConfirmed;
    }

    address[] public signers;
    mapping(address => bool) public isSigner;
    mapping(uint256 => Transaction) public transactions;
    uint256 public transactionCount;
    bool public paused;

    event SignerAdded(address indexed signer);
    event SignerRemoved(address indexed signer);
    event TransactionSubmitted(
        uint256 indexed txId,
        address indexed submitter,
        address indexed to,
        uint256 value,
        bytes data
    );
    event TransactionConfirmed(uint256 indexed txId, address indexed signer);
    event TransactionRevoked(uint256 indexed txId, address indexed signer);
    event TransactionExecuted(uint256 indexed txId);
    event Paused(address indexed by);
    event Unpaused(address indexed by);

    modifier onlySigner() {
        require(isSigner[msg.sender], "Not a signer");
        _;
    }

    modifier txExists(uint256 txId) {
        require(txId < transactionCount, "Transaction does not exist");
        _;
    }

    modifier notExecuted(uint256 txId) {
        require(!transactions[txId].executed, "Transaction already executed");
        _;
    }

    modifier notConfirmed(uint256 txId) {
        require(!transactions[txId].isConfirmed[msg.sender], "Transaction already confirmed");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    /**
     * @notice Initialize multisig with signers
     * @param _signers Array of signer addresses (must be exactly 5)
     */
    constructor(address[] memory _signers) {
        require(_signers.length == MAX_SIGNERS, "Must have exactly 5 signers");

        for (uint256 i = 0; i < _signers.length; i++) {
            address signer = _signers[i];
            require(signer != address(0), "Invalid signer address");
            require(!isSigner[signer], "Duplicate signer");

            isSigner[signer] = true;
            signers.push(signer);
            emit SignerAdded(signer);
        }
    }

    /**
     * @notice Submit a new transaction for approval
     * @param to Target address
     * @param value ETH value to send
     * @param data Transaction calldata
     * @return txId Transaction identifier
     */
    function submitTransaction(
        address to,
        uint256 value,
        bytes memory data
    ) public onlySigner whenNotPaused returns (uint256 txId) {
        require(to != address(0), "Invalid target address");

        txId = transactionCount;
        Transaction storage txn = transactions[txId];
        txn.to = to;
        txn.value = value;
        txn.data = data;
        txn.executed = false;
        txn.confirmations = 0;

        transactionCount++;

        emit TransactionSubmitted(txId, msg.sender, to, value, data);
    }

    /**
     * @notice Confirm a pending transaction
     * @param txId Transaction identifier
     */
    function confirmTransaction(
        uint256 txId
    ) public onlySigner txExists(txId) notExecuted(txId) notConfirmed(txId) whenNotPaused {
        Transaction storage txn = transactions[txId];
        txn.isConfirmed[msg.sender] = true;
        txn.confirmations++;

        emit TransactionConfirmed(txId, msg.sender);
    }

    /**
     * @notice Execute a transaction with sufficient confirmations
     * @param txId Transaction identifier
     */
    function executeTransaction(
        uint256 txId
    ) public onlySigner txExists(txId) notExecuted(txId) whenNotPaused {
        Transaction storage txn = transactions[txId];
        require(txn.confirmations >= REQUIRED_CONFIRMATIONS, "Insufficient confirmations");

        txn.executed = true;

        (bool success, ) = txn.to.call{value: txn.value}(txn.data);
        require(success, "Transaction execution failed");

        emit TransactionExecuted(txId);
    }

    /**
     * @notice Revoke confirmation for a transaction
     * @param txId Transaction identifier
     */
    function revokeConfirmation(
        uint256 txId
    ) public onlySigner txExists(txId) notExecuted(txId) {
        Transaction storage txn = transactions[txId];
        require(txn.isConfirmed[msg.sender], "Transaction not confirmed by sender");

        txn.isConfirmed[msg.sender] = false;
        txn.confirmations--;

        emit TransactionRevoked(txId, msg.sender);
    }

    /**
     * @notice Emergency pause function (requires multisig approval)
     */
    function pause() external onlySigner {
        paused = true;
        emit Paused(msg.sender);
    }

    /**
     * @notice Unpause the contract (requires multisig approval)
     */
    function unpause() external onlySigner {
        paused = false;
        emit Unpaused(msg.sender);
    }

    /**
     * @notice Get signers array
     * @return Array of signer addresses
     */
    function getSigners() external view returns (address[] memory) {
        return signers;
    }

    /**
     * @notice Check if transaction is confirmed by signer
     * @param txId Transaction ID
     * @param signer Signer address
     * @return true if confirmed
     */
    function isConfirmedBy(uint256 txId, address signer) external view returns (bool) {
        return transactions[txId].isConfirmed[signer];
    }

    /**
     * @notice Get transaction details
     * @param txId Transaction ID
     * @return to Target address
     * @return value ETH value
     * @return data Calldata
     * @return executed Execution status
     * @return confirmations Confirmation count
     */
    function getTransaction(
        uint256 txId
    )
        external
        view
        txExists(txId)
        returns (address to, uint256 value, bytes memory data, bool executed, uint256 confirmations)
    {
        Transaction storage txn = transactions[txId];
        return (txn.to, txn.value, txn.data, txn.executed, txn.confirmations);
    }

    receive() external payable {}
}
