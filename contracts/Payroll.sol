// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title Payroll
 * @author PayFlow Team
 * @notice Non-custodial payroll contract with RBAC and ERC-1155 payment proofs
 * @dev Deployed via PayrollFactory using EIP-1167 minimal proxy pattern
 *
 * Key Features:
 * - Non-custodial: No funds held, manager signs intent, frontend executes transfers
 * - RBAC: Manager and Member roles for granular access control
 * - ERC-1155: Mints non-transferable payment receipts as on-chain proofs
 * - EIP-712: Typed data signing for secure payroll authorization
 */
contract Payroll is
    AccessControl,
    ERC1155,
    EIP712,
    Nonces,
    ReentrancyGuard,
    Initializable
{
    using ECDSA for bytes32;
    using Strings for uint256;

    // ============ Roles ============
    bytes32 public constant MANAGER_ROLE = keccak256("MANAGER_ROLE");
    bytes32 public constant MEMBER_ROLE = keccak256("MEMBER_ROLE");

    // ============ Type Hashes for EIP-712 ============
    bytes32 public constant PAYROLL_TYPEHASH =
        keccak256(
            "PayrollExecution(uint256 projectId,address[] recipients,uint256[] amounts,uint256 nonce,uint256 deadline)"
        );

    bytes32 public constant SINGLE_PAYMENT_TYPEHASH =
        keccak256(
            "SinglePayment(uint256 projectId,address recipient,uint256 amount,uint256 nonce,uint256 deadline)"
        );

    // ============ Structs ============

    struct TeamMember {
        address wallet;
        uint256 salary; // Monthly salary in wei
        uint256 totalEarned; // Cumulative earnings
        uint256 lastPaidAt; // Timestamp of last payment
        uint256 paymentsCount; // Number of payments received
        bool isActive;
    }

    struct PayrollRecord {
        uint256 recordId;
        uint256 timestamp;
        uint256 totalAmount;
        uint256 recipientCount;
        address executor; // Who submitted the record
        address signer; // Manager who signed
        bytes32 proofHash; // Hash for ERC-1155 token ID
    }

    struct PaymentProof {
        uint256 projectId;
        uint256 recordId;
        address recipient;
        uint256 amount;
        uint256 timestamp;
    }

    struct SinglePayment {
        uint256 projectId;
        address recipient;
        uint256 amount;
        uint256 nonce;
        uint256 deadline;
    }

    struct PayrollExecution {
        uint256 projectId;
        address[] recipients;
        uint256[] amounts;
        uint256 nonce;
        uint256 deadline;
    }

    // ============ State Variables ============

    /// @notice Reference to the factory contract
    address public factory;

    /// @notice Unique project identifier
    uint256 public projectId;

    /// @notice Project name
    string public projectName;

    /// @notice Counter for payroll records
    uint256 public payrollRecordCounter;

    /// @notice Mapping of member address to their data
    mapping(address => TeamMember) public members;

    /// @notice Array of all member addresses for iteration
    address[] public memberAddresses;

    /// @notice Mapping from record ID to PayrollRecord
    mapping(uint256 => PayrollRecord) public payrollRecords;

    /// @notice Mapping from proof hash to PaymentProof details
    mapping(bytes32 => PaymentProof) public paymentProofs;

    /// @notice Mapping to track used signatures (prevent replay)
    mapping(bytes32 => bool) public usedSignatures;

    // ============ Events ============

    event Initialized(
        uint256 indexed projectId,
        string name,
        address indexed manager
    );
    event MemberAdded(address indexed member, uint256 salary);
    event MemberRemoved(address indexed member);
    event MemberUpdated(address indexed member, uint256 newSalary);
    event MemberDeactivated(address indexed member);
    event MemberReactivated(address indexed member);

    event PayrollRecorded(
        uint256 indexed recordId,
        uint256 totalAmount,
        uint256 recipientCount,
        address indexed executor,
        address indexed signer
    );

    event PaymentProofMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        uint256 amount,
        uint256 indexed recordId
    );

    event ManagerAdded(address indexed manager, address indexed addedBy);
    event ManagerRemoved(address indexed manager, address indexed removedBy);

    // ============ Custom Errors ============

    error NotManager();
    error NotMember();
    error AlreadyInitialized();
    error NotInitialized();
    error ZeroAddress();
    error ZeroSalary();
    error MemberAlreadyExists();
    error MemberNotFound();
    error MemberNotActive();
    error InvalidSignature();
    error SignatureExpired();
    error SignatureAlreadyUsed();
    error ArrayLengthMismatch();
    error InvalidNonce();
    error TransferNotAllowed();
    error NotFactory();

    // ============ Modifiers ============

    modifier onlyManager() {
        _checkManager();
        _;
    }

    modifier onlyFactory() {
        _checkFactory();
        _;
    }

    modifier whenInitialized() {
        _checkInitialized();
        _;
    }

    // ============ Internal Modifier Logic ============

    function _checkManager() internal view {
        if (!hasRole(MANAGER_ROLE, msg.sender)) revert NotManager();
    }

    function _checkFactory() internal view {
        if (msg.sender != factory) revert NotFactory();
    }

    function _checkInitialized() internal view {
        if (factory == address(0)) revert NotInitialized();
    }

    // ============ Constructor ============

    /**
     * @notice Constructor for the implementation contract
     * @dev Sets empty URI as this is meant to be cloned
     */
    constructor() ERC1155("") EIP712("PayFlow", "2.0") {
        // Implementation contract - disable initialization
        factory = address(1); // Prevents direct use
    }

    // ============ Initialization ============

    /**
     * @notice Initializes a cloned Payroll contract
     * @param _projectId Unique project identifier from factory
     * @param _name Project name
     * @param _manager Initial manager address
     * @param _initialMembers Array of initial member addresses
     * @param _initialSalaries Array of salaries for initial members
     */
    function initialize(
        uint256 _projectId,
        string calldata _name,
        address _manager,
        address[] calldata _initialMembers,
        uint256[] calldata _initialSalaries
    ) external initializer {
        if (_manager == address(0)) revert ZeroAddress();
        if (_initialMembers.length != _initialSalaries.length)
            revert ArrayLengthMismatch();

        factory = msg.sender;
        projectId = _projectId;
        projectName = _name;

        // Setup roles
        _grantRole(DEFAULT_ADMIN_ROLE, _manager);
        _grantRole(MANAGER_ROLE, _manager);

        // Add initial members
        uint256 membersLength = _initialMembers.length;
        for (uint256 i = 0; i < membersLength; ) {
            if (_initialMembers[i] != address(0) && _initialSalaries[i] > 0) {
                _addMember(_initialMembers[i], _initialSalaries[i]);
            }
            unchecked {
                ++i;
            }
        }

        emit Initialized(_projectId, _name, _manager);
    }

    // ============ Member Management ============

    /**
     * @notice Adds a new team member
     * @param _wallet Member's wallet address
     * @param _salary Monthly salary in wei
     */
    function addMember(
        address _wallet,
        uint256 _salary
    ) external onlyManager whenInitialized {
        _addMember(_wallet, _salary);

        // Notify factory to update member registry
        IPayrollFactory(factory).registerMemberAddition(projectId, _wallet);
    }

    /**
     * @notice Updates a member's salary
     * @param _wallet Member's wallet address
     * @param _newSalary New monthly salary in wei
     */
    function updateMemberSalary(
        address _wallet,
        uint256 _newSalary
    ) external onlyManager whenInitialized {
        if (_newSalary == 0) revert ZeroSalary();
        TeamMember storage member = members[_wallet];
        if (!member.isActive) revert MemberNotFound();

        member.salary = _newSalary;
        emit MemberUpdated(_wallet, _newSalary);
    }

    /**
     * @notice Deactivates a member (soft delete)
     * @param _wallet Member's wallet address
     */
    function deactivateMember(
        address _wallet
    ) external onlyManager whenInitialized {
        TeamMember storage member = members[_wallet];
        if (!member.isActive) revert MemberNotActive();

        member.isActive = false;
        _revokeRole(MEMBER_ROLE, _wallet);

        emit MemberDeactivated(_wallet);
    }

    /**
     * @notice Reactivates a previously deactivated member
     * @param _wallet Member's wallet address
     */
    function reactivateMember(
        address _wallet
    ) external onlyManager whenInitialized {
        TeamMember storage member = members[_wallet];
        if (member.wallet == address(0)) revert MemberNotFound();
        if (member.isActive) revert MemberAlreadyExists();

        member.isActive = true;
        _grantRole(MEMBER_ROLE, _wallet);

        emit MemberReactivated(_wallet);
    }

    /**
     * @notice Removes a member completely
     * @param _wallet Member's wallet address
     */
    function removeMember(
        address _wallet
    ) external onlyManager whenInitialized {
        TeamMember storage member = members[_wallet];
        if (member.wallet == address(0)) revert MemberNotFound();

        _revokeRole(MEMBER_ROLE, _wallet);
        delete members[_wallet];
        _removeFromAddressArray(memberAddresses, _wallet);

        // Notify factory
        IPayrollFactory(factory).registerMemberRemoval(projectId, _wallet);

        emit MemberRemoved(_wallet);
    }

    // ============ Manager Management ============

    /**
     * @notice Adds a new manager
     * @param _manager Address to grant manager role
     */
    function addManager(address _manager) external onlyManager whenInitialized {
        if (_manager == address(0)) revert ZeroAddress();
        _grantRole(MANAGER_ROLE, _manager);
        emit ManagerAdded(_manager, msg.sender);
    }

    /**
     * @notice Removes a manager (cannot remove self if last manager)
     * @param _manager Address to revoke manager role from
     */
    function removeManager(
        address _manager
    ) external onlyManager whenInitialized {
        if (_manager == msg.sender) {
            // Ensure at least one manager remains
            uint256 managerCount = 0;
            uint256 addrLength = memberAddresses.length;
            for (uint256 i = 0; i < addrLength; ) {
                if (hasRole(MANAGER_ROLE, memberAddresses[i])) {
                    managerCount++;
                }
                unchecked {
                    ++i;
                }
            }
            if (managerCount <= 1) revert NotManager(); // Cannot remove last manager
        }

        _revokeRole(MANAGER_ROLE, _manager);
        emit ManagerRemoved(_manager, msg.sender);
    }

    // ============ Payroll Recording ============

    /**
     * @notice Records a payroll execution with signature verification
     * @dev Called after frontend executes direct transfers
     * @param _recipients Array of recipient addresses
     * @param _amounts Array of amounts paid
     * @param _deadline Signature expiry timestamp
     * @param _signature Manager's EIP-712 signature
     */
    function recordPayroll(
        address[] calldata _recipients,
        uint256[] calldata _amounts,
        uint256 _deadline,
        bytes calldata _signature
    ) external nonReentrant whenInitialized {
        if (_recipients.length != _amounts.length) revert ArrayLengthMismatch();
        if (block.timestamp > _deadline) revert SignatureExpired();

        // Get signer's nonce
        address signer = _recoverPayrollSigner(
            _recipients,
            _amounts,
            _deadline,
            _signature
        );

        if (!hasRole(MANAGER_ROLE, signer)) revert InvalidSignature();

        // Check signature hasn't been used
        bytes32 sigHash = keccak256(_signature);
        if (usedSignatures[sigHash]) revert SignatureAlreadyUsed();
        usedSignatures[sigHash] = true;

        // Use nonce
        _useNonce(signer);

        // Create payroll record
        uint256 recordId = ++payrollRecordCounter;
        uint256 totalAmount = 0;

        uint256 amountsLength = _amounts.length;
        for (uint256 i = 0; i < amountsLength; ) {
            totalAmount += _amounts[i];
            unchecked {
                ++i;
            }
        }

        bytes32 proofHash = keccak256(
            abi.encodePacked(projectId, recordId, block.timestamp, totalAmount)
        );

        payrollRecords[recordId] = PayrollRecord({
            recordId: recordId,
            timestamp: block.timestamp,
            totalAmount: totalAmount,
            recipientCount: _recipients.length,
            executor: msg.sender,
            signer: signer,
            proofHash: proofHash
        });

        // Update member stats and mint proofs
        uint256 recipientsLength = _recipients.length;
        for (uint256 i = 0; i < recipientsLength; ) {
            _processPayment(recordId, _recipients[i], _amounts[i]);
            unchecked {
                ++i;
            }
        }

        emit PayrollRecorded(
            recordId,
            totalAmount,
            _recipients.length,
            msg.sender,
            signer
        );
    }

    /**
     * @notice Records a single payment with signature verification
     * @param _recipient Recipient address
     * @param _amount Amount paid
     * @param _deadline Signature expiry timestamp
     * @param _signature Manager's EIP-712 signature
     */
    function recordSinglePayment(
        address _recipient,
        uint256 _amount,
        uint256 _deadline,
        bytes calldata _signature
    ) external nonReentrant whenInitialized {
        if (block.timestamp > _deadline) revert SignatureExpired();

        address signer = _recoverSinglePaymentSigner(
            _recipient,
            _amount,
            _deadline,
            _signature
        );

        if (!hasRole(MANAGER_ROLE, signer)) revert InvalidSignature();

        bytes32 sigHash = keccak256(_signature);
        if (usedSignatures[sigHash]) revert SignatureAlreadyUsed();
        usedSignatures[sigHash] = true;

        _useNonce(signer);

        uint256 recordId = ++payrollRecordCounter;

        bytes32 proofHash = keccak256(
            abi.encodePacked(projectId, recordId, block.timestamp, _amount)
        );

        payrollRecords[recordId] = PayrollRecord({
            recordId: recordId,
            timestamp: block.timestamp,
            totalAmount: _amount,
            recipientCount: 1,
            executor: msg.sender,
            signer: signer,
            proofHash: proofHash
        });

        _processPayment(recordId, _recipient, _amount);

        emit PayrollRecorded(recordId, _amount, 1, msg.sender, signer);
    }

    // ============ View Functions ============

    /**
     * @notice Gets all team members
     * @return Array of TeamMember structs
     */
    function getTeamMembers() external view returns (TeamMember[] memory) {
        uint256 addrLength = memberAddresses.length;
        TeamMember[] memory allMembers = new TeamMember[](addrLength);
        for (uint256 i = 0; i < addrLength; ) {
            allMembers[i] = members[memberAddresses[i]];
            unchecked {
                ++i;
            }
        }
        return allMembers;
    }

    /**
     * @notice Gets active team members only
     * @return Array of active TeamMember structs
     */
    function getActiveMembers() external view returns (TeamMember[] memory) {
        uint256 addrLength = memberAddresses.length;
        uint256 activeCount = 0;
        for (uint256 i = 0; i < addrLength; ) {
            if (members[memberAddresses[i]].isActive) {
                activeCount++;
            }
            unchecked {
                ++i;
            }
        }

        TeamMember[] memory activeMembers = new TeamMember[](activeCount);
        uint256 index = 0;
        for (uint256 i = 0; i < addrLength; ) {
            if (members[memberAddresses[i]].isActive) {
                activeMembers[index] = members[memberAddresses[i]];
                index++;
            }
            unchecked {
                ++i;
            }
        }
        return activeMembers;
    }

    /**
     * @notice Gets total payroll amount for all active members
     * @return Total salary sum in wei
     */
    function getTotalPayrollAmount() external view returns (uint256) {
        uint256 total = 0;
        uint256 addrLength = memberAddresses.length;
        for (uint256 i = 0; i < addrLength; ) {
            TeamMember storage member = members[memberAddresses[i]];
            if (member.isActive) {
                total += member.salary;
            }
            unchecked {
                ++i;
            }
        }
        return total;
    }

    /**
     * @notice Gets member count (active and total)
     * @return active Number of active members
     * @return total Total number of members
     */
    function getMemberCount()
        external
        view
        returns (uint256 active, uint256 total)
    {
        total = memberAddresses.length;
        for (uint256 i = 0; i < total; ) {
            if (members[memberAddresses[i]].isActive) {
                active++;
            }
            unchecked {
                ++i;
            }
        }
    }

    /**
     * @notice Gets the current nonce for an address (for signing)
     * @param owner The address to check
     * @return Current nonce value
     */
    function getNonce(address owner) external view returns (uint256) {
        return nonces(owner);
    }

    /**
     * @notice Gets payroll records with pagination
     * @param _offset Starting index
     * @param _limit Maximum number of records to return
     * @return Array of PayrollRecord structs
     */
    function getPayrollRecords(
        uint256 _offset,
        uint256 _limit
    ) external view returns (PayrollRecord[] memory) {
        uint256 total = payrollRecordCounter;
        if (_offset >= total) {
            return new PayrollRecord[](0);
        }

        uint256 end = _offset + _limit;
        if (end > total) {
            end = total;
        }

        PayrollRecord[] memory records = new PayrollRecord[](end - _offset);
        for (uint256 i = _offset; i < end; ) {
            records[i - _offset] = payrollRecords[i + 1]; // Records are 1-indexed
            unchecked {
                ++i;
            }
        }
        return records;
    }

    /**
     * @notice Gets project statistics
     * @return totalMembers Total member count
     * @return activeMembers Active member count
     * @return totalPayrollRecords Total payroll records
     * @return totalPaidOut Total amount paid out
     */
    function getProjectStats()
        external
        view
        returns (
            uint256 totalMembers,
            uint256 activeMembers,
            uint256 totalPayrollRecords,
            uint256 totalPaidOut
        )
    {
        totalMembers = memberAddresses.length;
        totalPayrollRecords = payrollRecordCounter;

        for (uint256 i = 0; i < totalMembers; ) {
            TeamMember storage member = members[memberAddresses[i]];
            if (member.isActive) {
                activeMembers++;
            }
            totalPaidOut += member.totalEarned;
            unchecked {
                ++i;
            }
        }
    }

    /**
     * @notice Gets the domain separator for EIP-712
     * @return The domain separator hash
     */
    function domainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    /**
     * @notice Builds a SinglePayment struct for signing
     * @param _recipient Recipient address
     * @param _amount Payment amount in wei
     * @param _deadline Signature expiry timestamp
     * @return payment The SinglePayment struct ready for EIP-712 signing
     */
    function buildSinglePayment(
        address _recipient,
        uint256 _amount,
        uint256 _deadline
    ) external view returns (SinglePayment memory payment) {
        payment = SinglePayment({
            projectId: projectId,
            recipient: _recipient,
            amount: _amount,
            nonce: nonces(msg.sender),
            deadline: _deadline
        });
    }

    /**
     * @notice Builds a PayrollExecution struct for signing
     * @param _recipients Array of recipient addresses
     * @param _amounts Array of payment amounts in wei
     * @param _deadline Signature expiry timestamp
     * @return execution The PayrollExecution struct ready for EIP-712 signing
     */
    function buildPayrollExecution(
        address[] calldata _recipients,
        uint256[] calldata _amounts,
        uint256 _deadline
    ) external view returns (PayrollExecution memory execution) {
        execution = PayrollExecution({
            projectId: projectId,
            recipients: _recipients,
            amounts: _amounts,
            nonce: nonces(msg.sender),
            deadline: _deadline
        });
    }

    /**
     * @notice Computes the EIP-712 hash for a SinglePayment
     * @param _payment The SinglePayment struct
     * @return The typed data hash ready for signing
     */
    function hashSinglePayment(
        SinglePayment calldata _payment
    ) external view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                SINGLE_PAYMENT_TYPEHASH,
                _payment.projectId,
                _payment.recipient,
                _payment.amount,
                _payment.nonce,
                _payment.deadline
            )
        );
        return _hashTypedDataV4(structHash);
    }

    /**
     * @notice Computes the EIP-712 hash for a PayrollExecution
     * @param _execution The PayrollExecution struct
     * @return The typed data hash ready for signing
     */
    function hashPayrollExecution(
        PayrollExecution calldata _execution
    ) external view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                PAYROLL_TYPEHASH,
                _execution.projectId,
                keccak256(abi.encodePacked(_execution.recipients)),
                keccak256(abi.encodePacked(_execution.amounts)),
                _execution.nonce,
                _execution.deadline
            )
        );
        return _hashTypedDataV4(structHash);
    }

    // ============ ERC1155 Overrides ============

    /**
     * @notice Returns the URI for a token (payment proof metadata)
     * @param tokenId The token ID (proof hash)
     * @return URI string
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        bytes32 proofHash = bytes32(tokenId);
        PaymentProof storage proof = paymentProofs[proofHash];

        // Return a data URI with payment details
        return
            string(
                abi.encodePacked(
                    "data:application/json,{",
                    '"name":"PayFlow Payment Proof",',
                    '"description":"Non-transferable payment receipt",',
                    '"projectId":',
                    proof.projectId.toString(),
                    ",",
                    '"recordId":',
                    proof.recordId.toString(),
                    ",",
                    '"amount":',
                    proof.amount.toString(),
                    ",",
                    '"timestamp":',
                    proof.timestamp.toString(),
                    "}"
                )
            );
    }

    /**
     * @notice Prevents transfers of payment proofs (soulbound)
     */
    function safeTransferFrom(
        address,
        address,
        uint256,
        uint256,
        bytes memory
    ) public pure override {
        revert TransferNotAllowed();
    }

    /**
     * @notice Prevents batch transfers of payment proofs (soulbound)
     */
    function safeBatchTransferFrom(
        address,
        address,
        uint256[] memory,
        uint256[] memory,
        bytes memory
    ) public pure override {
        revert TransferNotAllowed();
    }

    // ============ Internal Functions ============

    /**
     * @dev Adds a member internally
     */
    function _addMember(address _wallet, uint256 _salary) internal {
        if (_wallet == address(0)) revert ZeroAddress();
        if (_salary == 0) revert ZeroSalary();
        if (members[_wallet].isActive) revert MemberAlreadyExists();

        members[_wallet] = TeamMember({
            wallet: _wallet,
            salary: _salary,
            totalEarned: 0,
            lastPaidAt: 0,
            paymentsCount: 0,
            isActive: true
        });

        memberAddresses.push(_wallet);
        _grantRole(MEMBER_ROLE, _wallet);

        emit MemberAdded(_wallet, _salary);
    }

    /**
     * @dev Processes a payment: updates stats and mints proof
     */
    function _processPayment(
        uint256 _recordId,
        address _recipient,
        uint256 _amount
    ) internal {
        // Update member stats if they exist
        TeamMember storage member = members[_recipient];
        if (member.isActive) {
            member.totalEarned += _amount;
            member.lastPaidAt = block.timestamp;
            member.paymentsCount++;
        }

        // Create proof hash and mint ERC-1155 token
        bytes32 proofHash = keccak256(
            abi.encodePacked(
                projectId,
                _recordId,
                _recipient,
                _amount,
                block.timestamp
            )
        );

        paymentProofs[proofHash] = PaymentProof({
            projectId: projectId,
            recordId: _recordId,
            recipient: _recipient,
            amount: _amount,
            timestamp: block.timestamp
        });

        // Mint proof token to recipient
        _mint(_recipient, uint256(proofHash), 1, "");

        emit PaymentProofMinted(
            uint256(proofHash),
            _recipient,
            _amount,
            _recordId
        );
    }

    /**
     * @dev Recovers the signer from a payroll execution signature
     */
    function _recoverPayrollSigner(
        address[] calldata _recipients,
        uint256[] calldata _amounts,
        uint256 _deadline,
        bytes calldata _signature
    ) internal view returns (address) {
        bytes32 structHash = keccak256(
            abi.encode(
                PAYROLL_TYPEHASH,
                projectId,
                keccak256(abi.encodePacked(_recipients)),
                keccak256(abi.encodePacked(_amounts)),
                nonces(msg.sender),
                _deadline
            )
        );

        bytes32 hash = _hashTypedDataV4(structHash);
        return ECDSA.recover(hash, _signature);
    }

    /**
     * @dev Recovers the signer from a single payment signature
     */
    function _recoverSinglePaymentSigner(
        address _recipient,
        uint256 _amount,
        uint256 _deadline,
        bytes calldata _signature
    ) internal view returns (address) {
        bytes32 structHash = keccak256(
            abi.encode(
                SINGLE_PAYMENT_TYPEHASH,
                projectId,
                _recipient,
                _amount,
                nonces(msg.sender),
                _deadline
            )
        );

        bytes32 hash = _hashTypedDataV4(structHash);
        return ECDSA.recover(hash, _signature);
    }

    /**
     * @dev Removes an address from an array
     */
    function _removeFromAddressArray(
        address[] storage _array,
        address _value
    ) internal {
        uint256 arrLength = _array.length;
        for (uint256 i = 0; i < arrLength; ) {
            if (_array[i] == _value) {
                _array[i] = _array[arrLength - 1];
                _array.pop();
                break;
            }
            unchecked {
                ++i;
            }
        }
    }

    /**
     * @notice Required override for AccessControl + ERC1155
     */
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(AccessControl, ERC1155) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}

// ============ Interface for Factory Callbacks ============

interface IPayrollFactory {
    function registerMemberAddition(uint256 projectId, address member) external;

    function registerMemberRemoval(uint256 projectId, address member) external;
}
