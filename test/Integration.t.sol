// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console} from "forge-std/Test.sol";
import {PayrollFactory} from "../contracts/PayrollFactory.sol";
import {Payroll} from "../contracts/Payroll.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title IntegrationTest
 * @notice End-to-end integration tests for the PayFlow system
 */
contract IntegrationTest is Test {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    PayrollFactory public factory;

    uint256 public manager1PrivateKey = 0xA11CE;
    uint256 public manager2PrivateKey = 0xB0B;

    address public manager1;
    address public manager2;
    address public member1 = makeAddr("member1");
    address public member2 = makeAddr("member2");
    address public member3 = makeAddr("member3");

    function setUp() public {
        manager1 = vm.addr(manager1PrivateKey);
        manager2 = vm.addr(manager2PrivateKey);

        // Fund accounts
        vm.deal(manager1, 100 ether);
        vm.deal(manager2, 100 ether);
        vm.deal(member1, 10 ether);
        vm.deal(member2, 10 ether);
        vm.deal(member3, 10 ether);

        factory = new PayrollFactory();
    }

    /**
     * @notice Full lifecycle test: create project -> add members -> run payroll -> check proofs
     */
    function test_FullPayrollLifecycle() public {
        // ============ Step 1: Create Project ============
        console.log("Step 1: Creating project...");

        vm.prank(manager1);
        address[] memory initialMembers = new address[](2);
        initialMembers[0] = member1;
        initialMembers[1] = member2;

        uint256[] memory initialSalaries = new uint256[](2);
        initialSalaries[0] = 1 ether;
        initialSalaries[1] = 0.5 ether;

        (uint256 projectId, address payrollAddress) = factory.createPayroll(
            "Integration Test Project",
            initialMembers,
            initialSalaries
        );
        Payroll payroll = Payroll(payrollAddress);

        assertEq(projectId, 1);
        console.log("Project created with ID:", projectId);

        // ============ Step 2: Add another member ============
        console.log("Step 2: Adding new member...");

        vm.prank(manager1);
        payroll.addMember(member3, 0.75 ether);

        Payroll.TeamMember[] memory teamMembers = payroll.getTeamMembers();
        assertEq(teamMembers.length, 3);
        console.log("Total members:", teamMembers.length);

        // ============ Step 3: Run first payroll ============
        console.log("Step 3: Running first payroll...");

        address[] memory recipients = new address[](3);
        recipients[0] = member1;
        recipients[1] = member2;
        recipients[2] = member3;

        uint256[] memory amounts = new uint256[](3);
        amounts[0] = 1 ether;
        amounts[1] = 0.5 ether;
        amounts[2] = 0.75 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager1);

        bytes memory signature = _signPayroll(
            payroll,
            projectId,
            recipients,
            amounts,
            nonce,
            deadline,
            manager1PrivateKey
        );

        vm.prank(manager1);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        console.log("Payroll recorded successfully");

        // ============ Step 4: Check project stats ============
        console.log("Step 4: Checking project stats...");

        (
            uint256 totalMembers,
            uint256 activeMembers,
            uint256 totalPayrollRecords,
            uint256 totalPaidOut
        ) = payroll.getProjectStats();

        assertEq(totalMembers, 3);
        assertEq(activeMembers, 3);
        assertEq(totalPaidOut, 2.25 ether);
        assertEq(totalPayrollRecords, 1);

        console.log("Total Paid Out:", totalPaidOut);
        console.log("Integration test completed successfully!");
    }

    /**
     * @notice Test multiple managers creating multiple projects
     */
    function test_MultipleManagersMultipleProjects() public {
        // Manager 1 creates 2 projects
        vm.startPrank(manager1);

        address[] memory members = new address[](1);
        members[0] = member1;
        uint256[] memory salaries = new uint256[](1);
        salaries[0] = 1 ether;

        factory.createPayroll("Manager1 Project A", members, salaries);
        factory.createPayroll("Manager1 Project B", members, salaries);

        vm.stopPrank();

        // Manager 2 creates 1 project with different members
        vm.startPrank(manager2);

        members[0] = member2;
        factory.createPayroll("Manager2 Project", members, salaries);

        vm.stopPrank();

        // Verify factory tracking
        uint256[] memory manager1Projects = factory.getProjectsForManager(
            manager1
        );
        uint256[] memory manager2Projects = factory.getProjectsForManager(
            manager2
        );

        assertEq(manager1Projects.length, 2);
        assertEq(manager2Projects.length, 1);

        // Verify member tracking
        uint256[] memory member1Projects = factory.getProjectsForMember(
            member1
        );
        uint256[] memory member2Projects = factory.getProjectsForMember(
            member2
        );

        assertEq(member1Projects.length, 2, "Member1 should be in 2 projects");
        assertEq(member2Projects.length, 1, "Member2 should be in 1 project");

        console.log("Multiple managers test passed!");
    }

    /**
     * @notice Test member added after project creation
     */
    function test_MemberAddedLater() public {
        // Create project without members
        vm.prank(manager1);
        address[] memory noMembers = new address[](0);
        uint256[] memory noSalaries = new uint256[](0);
        (uint256 projectId, address payrollAddress) = factory.createPayroll(
            "Empty Project",
            noMembers,
            noSalaries
        );

        Payroll payroll = Payroll(payrollAddress);

        // Verify no members initially
        Payroll.TeamMember[] memory teamMembers = payroll.getTeamMembers();
        assertEq(teamMembers.length, 0);

        // Add member
        vm.prank(manager1);
        payroll.addMember(member1, 1 ether);

        // Verify member was added
        teamMembers = payroll.getTeamMembers();
        assertEq(teamMembers.length, 1);
        assertEq(teamMembers[0].wallet, member1);

        // Verify factory knows about the member
        uint256[] memory member1Projects = factory.getProjectsForMember(
            member1
        );
        assertEq(member1Projects.length, 1);
        assertEq(member1Projects[0], projectId);
    }

    // ============ Helper Functions ============

    function _signPayroll(
        Payroll payroll,
        uint256 projectId,
        address[] memory recipients,
        uint256[] memory amounts,
        uint256 nonce,
        uint256 deadline,
        uint256 privateKey
    ) internal view returns (bytes memory) {
        bytes32 structHash = keccak256(
            abi.encode(
                payroll.PAYROLL_TYPEHASH(),
                projectId,
                keccak256(abi.encodePacked(recipients)),
                keccak256(abi.encodePacked(amounts)),
                nonce,
                deadline
            )
        );

        bytes32 domainSeparator = keccak256(
            abi.encode(
                keccak256(
                    "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
                ),
                keccak256(bytes("PayFlow")),
                keccak256(bytes("2.0")),
                block.chainid,
                address(payroll)
            )
        );

        bytes32 digest = MessageHashUtils.toTypedDataHash(
            domainSeparator,
            structHash
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, digest);
        return abi.encodePacked(r, s, v);
    }
}
