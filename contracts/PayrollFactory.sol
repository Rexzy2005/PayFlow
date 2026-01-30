// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Payroll} from "./Payroll.sol";

/**
 * @title PayrollFactory
 * @author PayFlow Team
 * @notice Factory contract for deploying isolated Payroll instances per project/team
 * @dev Uses EIP-1167 minimal proxy pattern for gas-efficient deployments
 */
contract PayrollFactory is AccessControl, ReentrancyGuard {
    using Clones for address;

    // ============ Roles ============
    bytes32 public constant FACTORY_ADMIN_ROLE =
        keccak256("FACTORY_ADMIN_ROLE");

    // ============ State Variables ============

    /// @notice The implementation contract address for cloning
    address public immutable PAYROLL_IMPLEMENTATION;

    /// @notice Counter for generating unique project IDs
    uint256 public projectIdCounter;

    /// @notice Mapping from project ID to deployed Payroll contract address
    mapping(uint256 => address) public payrollContracts;

    /// @notice Mapping from manager address to array of their project IDs
    mapping(address => uint256[]) public managerProjects;

    /// @notice Mapping from member address to array of project IDs they belong to
    mapping(address => uint256[]) public memberProjects;

    /// @notice Mapping to check if an address is a registered payroll contract
    mapping(address => bool) public isPayrollContract;

    /// @notice Mapping from project ID to project metadata
    mapping(uint256 => ProjectInfo) public projectInfo;

    // ============ Structs ============

    struct ProjectInfo {
        uint256 projectId;
        string name;
        address payrollContract;
        address creator;
        uint256 createdAt;
        bool isActive;
    }

    // ============ Events ============

    event PayrollCreated(
        uint256 indexed projectId,
        address indexed payrollContract,
        address indexed creator,
        string name
    );

    event ProjectDeactivated(uint256 indexed projectId, address indexed by);
    event ProjectReactivated(uint256 indexed projectId, address indexed by);
    event MemberAddedToProject(
        uint256 indexed projectId,
        address indexed member
    );
    event MemberRemovedFromProject(
        uint256 indexed projectId,
        address indexed member
    );

    // ============ Custom Errors ============

    error InvalidProjectId();
    error ProjectNotActive();
    error ProjectAlreadyExists();
    error ZeroAddress();
    error EmptyProjectName();
    error NotProjectManager();
    error ArrayLengthMismatch();

    // ============ Constructor ============

    /**
     * @notice Initializes the factory with a Payroll implementation for cloning
     */
    constructor() {
        // Deploy the implementation contract
        PAYROLL_IMPLEMENTATION = address(new Payroll());

        // Grant admin role to deployer
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(FACTORY_ADMIN_ROLE, msg.sender);
    }

    // ============ External Functions ============

    /**
     * @notice Creates a new Payroll contract for a project/team
     * @param _name The project name
     * @param _initialMembers Array of initial team member addresses
     * @param _initialSalaries Array of salaries (in wei) corresponding to members
     * @return projectId The unique ID assigned to this project
     * @return payrollAddress The address of the deployed Payroll contract
     */
    function createPayroll(
        string calldata _name,
        address[] calldata _initialMembers,
        uint256[] calldata _initialSalaries
    )
        external
        nonReentrant
        returns (uint256 projectId, address payrollAddress)
    {
        if (bytes(_name).length == 0) revert EmptyProjectName();
        if (_initialMembers.length != _initialSalaries.length)
            revert ArrayLengthMismatch();

        // Increment and assign project ID
        projectId = ++projectIdCounter;

        // Deploy a minimal proxy clone
        payrollAddress = PAYROLL_IMPLEMENTATION.clone();

        // Initialize the cloned Payroll contract
        Payroll(payrollAddress).initialize(
            projectId,
            _name,
            msg.sender,
            _initialMembers,
            _initialSalaries
        );

        // Update registry mappings
        payrollContracts[projectId] = payrollAddress;
        isPayrollContract[payrollAddress] = true;
        managerProjects[msg.sender].push(projectId);

        // Track member associations
        uint256 membersLength = _initialMembers.length;
        for (uint256 i = 0; i < membersLength; ) {
            if (_initialMembers[i] != address(0)) {
                memberProjects[_initialMembers[i]].push(projectId);
                emit MemberAddedToProject(projectId, _initialMembers[i]);
            }
            unchecked {
                ++i;
            }
        }

        // Store project info
        projectInfo[projectId] = ProjectInfo({
            projectId: projectId,
            name: _name,
            payrollContract: payrollAddress,
            creator: msg.sender,
            createdAt: block.timestamp,
            isActive: true
        });

        emit PayrollCreated(projectId, payrollAddress, msg.sender, _name);
    }

    /**
     * @notice Registers a member being added to a project (called by Payroll contracts)
     * @param _projectId The project ID
     * @param _member The member address being added
     */
    function registerMemberAddition(
        uint256 _projectId,
        address _member
    ) external {
        if (!isPayrollContract[msg.sender]) revert NotProjectManager();
        if (payrollContracts[_projectId] != msg.sender)
            revert InvalidProjectId();

        memberProjects[_member].push(_projectId);
        emit MemberAddedToProject(_projectId, _member);
    }

    /**
     * @notice Registers a member being removed from a project (called by Payroll contracts)
     * @param _projectId The project ID
     * @param _member The member address being removed
     */
    function registerMemberRemoval(
        uint256 _projectId,
        address _member
    ) external {
        if (!isPayrollContract[msg.sender]) revert NotProjectManager();
        if (payrollContracts[_projectId] != msg.sender)
            revert InvalidProjectId();

        _removeFromArray(memberProjects[_member], _projectId);
        emit MemberRemovedFromProject(_projectId, _member);
    }

    /**
     * @notice Deactivates a project
     * @param _projectId The project ID to deactivate
     */
    function deactivateProject(uint256 _projectId) external {
        ProjectInfo storage info = projectInfo[_projectId];
        if (info.payrollContract == address(0)) revert InvalidProjectId();

        Payroll payroll = Payroll(info.payrollContract);
        if (!payroll.hasRole(payroll.MANAGER_ROLE(), msg.sender))
            revert NotProjectManager();

        info.isActive = false;
        emit ProjectDeactivated(_projectId, msg.sender);
    }

    /**
     * @notice Reactivates a project
     * @param _projectId The project ID to reactivate
     */
    function reactivateProject(uint256 _projectId) external {
        ProjectInfo storage info = projectInfo[_projectId];
        if (info.payrollContract == address(0)) revert InvalidProjectId();

        Payroll payroll = Payroll(info.payrollContract);
        if (!payroll.hasRole(payroll.MANAGER_ROLE(), msg.sender))
            revert NotProjectManager();

        info.isActive = true;
        emit ProjectReactivated(_projectId, msg.sender);
    }

    // ============ View Functions ============

    /**
     * @notice Gets all project IDs managed by an address
     * @param _manager The manager address
     * @return Array of project IDs
     */
    function getProjectsForManager(
        address _manager
    ) external view returns (uint256[] memory) {
        return managerProjects[_manager];
    }

    /**
     * @notice Gets all project IDs where an address is a member
     * @param _member The member address
     * @return Array of project IDs
     */
    function getProjectsForMember(
        address _member
    ) external view returns (uint256[] memory) {
        return memberProjects[_member];
    }

    /**
     * @notice Gets the Payroll contract address for a project
     * @param _projectId The project ID
     * @return The Payroll contract address
     */
    function getPayrollContract(
        uint256 _projectId
    ) external view returns (address) {
        return payrollContracts[_projectId];
    }

    /**
     * @notice Gets detailed info for multiple projects
     * @param _projectIds Array of project IDs
     * @return Array of ProjectInfo structs
     */
    function getProjectsInfo(
        uint256[] calldata _projectIds
    ) external view returns (ProjectInfo[] memory) {
        uint256 idsLength = _projectIds.length;
        ProjectInfo[] memory infos = new ProjectInfo[](idsLength);
        for (uint256 i = 0; i < idsLength; ) {
            infos[i] = projectInfo[_projectIds[i]];
            unchecked {
                ++i;
            }
        }
        return infos;
    }

    /**
     * @notice Gets all active projects count
     * @return count Number of active projects
     */
    function getActiveProjectsCount() external view returns (uint256 count) {
        uint256 totalProjects = projectIdCounter;
        for (uint256 i = 1; i <= totalProjects; ) {
            if (projectInfo[i].isActive) {
                count++;
            }
            unchecked {
                ++i;
            }
        }
    }

    /**
     * @notice Checks if a project exists and is active
     * @param _projectId The project ID
     * @return exists Whether the project exists
     * @return active Whether the project is active
     */
    function projectStatus(
        uint256 _projectId
    ) external view returns (bool exists, bool active) {
        ProjectInfo storage info = projectInfo[_projectId];
        exists = info.payrollContract != address(0);
        active = info.isActive;
    }

    // ============ Internal Functions ============

    /**
     * @dev Removes an element from a uint256 array
     * @param _array The array to modify
     * @param _value The value to remove
     */
    function _removeFromArray(
        uint256[] storage _array,
        uint256 _value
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
}
