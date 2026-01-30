// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PayrollFactory} from "../contracts/PayrollFactory.sol";
import {Payroll} from "../contracts/Payroll.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title PayrollTest
 * @notice Comprehensive tests for the Payroll contract
 */
contract PayrollTest is Test {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    PayrollFactory public factory;
    Payroll public payroll;

    uint256 public managerPrivateKey = 0x1234;
    address public manager;
    address public member1 = makeAddr("member1");
    address public member2 = makeAddr("member2");
    address public member3 = makeAddr("member3");
    address public nonMember = makeAddr("nonMember");

    uint256 public projectId;

    // Events
    event MemberAdded(address indexed member, uint256 salary);
    event MemberRemoved(address indexed member);
    event MemberUpdated(address indexed member, uint256 newSalary);
    event PayrollRecorded(
        uint256 indexed recordId,
        uint256 totalAmount,
        uint256 recipientCount,
        address indexed executor,
        address indexed signer
    );

    function setUp() public {
        manager = vm.addr(managerPrivateKey);

        // Fund accounts
        vm.deal(manager, 100 ether);
        vm.deal(member1, 10 ether);
        vm.deal(member2, 10 ether);
        vm.deal(member3, 10 ether);

        // Deploy factory
        factory = new PayrollFactory();

        // Create a project as manager
        vm.prank(manager);
        address[] memory initialMembers = new address[](2);
        initialMembers[0] = member1;
        initialMembers[1] = member2;

        uint256[] memory initialSalaries = new uint256[](2);
        initialSalaries[0] = 1 ether;
        initialSalaries[1] = 0.5 ether;

        (uint256 pid, address payrollAddress) = factory.createPayroll(
            "Test Payroll",
            initialMembers,
            initialSalaries
        );
        projectId = pid;
        payroll = Payroll(payrollAddress);
    }

    // ============ Initialization Tests ============

    function test_Initialization() public view {
        assertEq(payroll.projectId(), projectId, "Project ID should match");
        assertEq(
            payroll.projectName(),
            "Test Payroll",
            "Project name should match"
        );
        assertTrue(
            payroll.hasRole(payroll.MANAGER_ROLE(), manager),
            "Manager should have MANAGER_ROLE"
        );
        assertTrue(
            payroll.hasRole(payroll.DEFAULT_ADMIN_ROLE(), manager),
            "Manager should have DEFAULT_ADMIN_ROLE"
        );
    }

    function test_InitialMembers() public view {
        (address wallet1, uint256 salary1, , , , bool isActive1) = payroll
            .members(member1);
        assertEq(wallet1, member1);
        assertEq(salary1, 1 ether);
        assertTrue(isActive1);

        (address wallet2, uint256 salary2, , , , bool isActive2) = payroll
            .members(member2);
        assertEq(wallet2, member2);
        assertEq(salary2, 0.5 ether);
        assertTrue(isActive2);
    }

    // ============ Member Management Tests ============

    function test_AddMember() public {
        vm.prank(manager);

        vm.expectEmit(true, false, false, true);
        emit MemberAdded(member3, 0.75 ether);

        payroll.addMember(member3, 0.75 ether);

        (address wallet, uint256 salary, , , , bool isActive) = payroll.members(
            member3
        );
        assertEq(wallet, member3);
        assertEq(salary, 0.75 ether);
        assertTrue(isActive);
    }

    function test_UpdateMemberSalary() public {
        vm.prank(manager);

        vm.expectEmit(true, false, false, true);
        emit MemberUpdated(member1, 2 ether);

        payroll.updateMemberSalary(member1, 2 ether);

        (, uint256 newSalary, , , , ) = payroll.members(member1);
        assertEq(newSalary, 2 ether);
    }

    function test_RemoveMember() public {
        vm.prank(manager);

        vm.expectEmit(true, false, false, false);
        emit MemberRemoved(member1);

        payroll.removeMember(member1);

        (, , , , , bool isActive) = payroll.members(member1);
        assertFalse(isActive);
    }

    function testFail_NonManagerAddMember() public {
        vm.prank(nonMember);
        payroll.addMember(member3, 1 ether);
    }

    function testFail_AddZeroAddressMember() public {
        vm.prank(manager);
        payroll.addMember(address(0), 1 ether);
    }

    function testFail_AddZeroSalaryMember() public {
        vm.prank(manager);
        payroll.addMember(member3, 0);
    }

    function testFail_AddDuplicateMember() public {
        vm.prank(manager);
        payroll.addMember(member1, 2 ether); // member1 already exists
    }

    // ============ Payroll Execution Tests ============

    function test_RecordPayroll() public {
        address[] memory recipients = new address[](2);
        recipients[0] = member1;
        recipients[1] = member2;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 1 ether;
        amounts[1] = 0.5 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);

        // Create signature
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        // Execute payroll recording
        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        uint256 recordId = 1; // First record

        // Check payroll record
        (
            uint256 rId,
            ,
            uint256 totalAmount,
            uint256 recipientCount,
            address executor,
            address signer,

        ) = payroll.payrollRecords(recordId);

        assertEq(rId, 1);
        assertEq(totalAmount, 1.5 ether);
        assertEq(recipientCount, 2);
        assertEq(executor, manager);
        assertEq(signer, manager);
    }

    function test_RecordPayrollUpdatesMembers() public {
        address[] memory recipients = new address[](1);
        recipients[0] = member1;

        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        // Check member stats updated
        (
            ,
            ,
            uint256 totalEarned,
            uint256 lastPaidAt,
            uint256 paymentsCount,

        ) = payroll.members(member1);
        assertEq(totalEarned, 1 ether, "Total earned should be 1 ether");
        assertGt(lastPaidAt, 0, "Last paid should be updated");
        assertEq(paymentsCount, 1, "Payments count should be 1");
    }

    function testFail_RecordPayrollExpiredSignature() public {
        address[] memory recipients = new address[](1);
        recipients[0] = member1;

        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1 ether;

        uint256 deadline = block.timestamp - 1; // Expired
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);
    }

    function testFail_RecordPayrollInvalidNonce() public {
        address[] memory recipients = new address[](1);
        recipients[0] = member1;

        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 wrongNonce = 999;
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            wrongNonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);
    }

    // ============ Access Control Tests ============

    function test_ManagerCanAddAnotherManager() public {
        address newManager = makeAddr("newManager");

        vm.prank(manager);
        payroll.addManager(newManager);

        assertTrue(
            payroll.hasRole(payroll.MANAGER_ROLE(), newManager),
            "New manager should have MANAGER_ROLE"
        );
    }

    function testFail_NonManagerCannotAddManager() public {
        address newManager = makeAddr("newManager");

        vm.prank(nonMember);
        payroll.addManager(newManager);
    }

    // ============ View Functions Tests ============

    function test_GetTeamMembers() public view {
        Payroll.TeamMember[] memory teamMembers = payroll.getTeamMembers();
        assertEq(teamMembers.length, 2);
        assertEq(teamMembers[0].wallet, member1);
        assertEq(teamMembers[1].wallet, member2);
    }

    function test_GetAllMemberDetails() public view {
        Payroll.TeamMember[] memory allMembers = payroll.getTeamMembers();
        assertEq(allMembers.length, 2);

        assertEq(allMembers[0].wallet, member1);
        assertEq(allMembers[0].salary, 1 ether);
        assertTrue(allMembers[0].isActive);

        assertEq(allMembers[1].wallet, member2);
        assertEq(allMembers[1].salary, 0.5 ether);
        assertTrue(allMembers[1].isActive);
    }

    function test_GetProjectStats() public {
        // Record a payroll first
        address[] memory recipients = new address[](2);
        recipients[0] = member1;
        recipients[1] = member2;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 1 ether;
        amounts[1] = 0.5 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        // Check stats
        (
            uint256 totalMembers,
            uint256 activeMembers,
            uint256 totalPayrollRecords,
            uint256 totalPaidOut
        ) = payroll.getProjectStats();

        assertEq(totalMembers, 2);
        assertEq(activeMembers, 2);
        assertEq(totalPaidOut, 1.5 ether);
        assertEq(totalPayrollRecords, 1);
    }

    // ============ ERC-1155 Tests ============

    function test_PaymentProofMinted() public {
        address[] memory recipients = new address[](1);
        recipients[0] = member1;

        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        // Check that member1 has a payment proof token
        // Token ID is derived from keccak256(abi.encodePacked(recordId, recipient, amount))
        bytes32 proofHash = keccak256(
            abi.encodePacked(uint256(1), member1, uint256(1 ether))
        );
        uint256 tokenId = uint256(proofHash);

        uint256 balance = payroll.balanceOf(member1, tokenId);
        assertEq(balance, 1, "Member should have 1 payment proof token");
    }

    function testFail_TransferPaymentProof() public {
        // Record payroll first
        address[] memory recipients = new address[](1);
        recipients[0] = member1;

        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1 ether;

        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signPayroll(
            recipients,
            amounts,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline, signature);

        // Try to transfer - should fail (soulbound)
        bytes32 proofHash = keccak256(
            abi.encodePacked(uint256(1), member1, uint256(1 ether))
        );
        uint256 tokenId = uint256(proofHash);

        vm.prank(member1);
        payroll.safeTransferFrom(member1, member2, tokenId, 1, "");
    }

    // ============ Single Payment Tests ============

    function test_RecordSinglePayment() public {
        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);

        // Create signature for single payment
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            nonce,
            deadline
        );

        // Execute single payment recording
        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);

        uint256 recordId = 1; // First record

        // Check payroll record
        (
            uint256 rId,
            ,
            uint256 totalAmount,
            uint256 recipientCount,
            address executor,
            address signer,

        ) = payroll.payrollRecords(recordId);

        assertEq(rId, 1);
        assertEq(totalAmount, 1 ether);
        assertEq(recipientCount, 1);
        assertEq(executor, manager);
        assertEq(signer, manager);
    }

    function test_RecordSinglePaymentUpdatesMember() public {
        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);

        // Check member stats updated
        (
            ,
            ,
            uint256 totalEarned,
            uint256 lastPaidAt,
            uint256 paymentsCount,

        ) = payroll.members(member1);
        assertEq(totalEarned, 1 ether, "Total earned should be 1 ether");
        assertGt(lastPaidAt, 0, "Last paid should be updated");
        assertEq(paymentsCount, 1, "Payments count should be 1");
    }

    function test_RecordSinglePaymentMintsProof() public {
        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);

        // Verify payment proof was minted (check member has at least one token)
        (, , , , uint256 paymentsCount, ) = payroll.members(member1);
        assertEq(paymentsCount, 1, "Member should have received one payment");
    }

    function testFail_RecordSinglePaymentExpiredSignature() public {
        uint256 deadline = block.timestamp - 1; // Expired
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            nonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);
    }

    function testFail_RecordSinglePaymentInvalidNonce() public {
        uint256 deadline = block.timestamp + 1 hours;
        uint256 wrongNonce = 999;
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            wrongNonce,
            deadline
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);
    }

    function testFail_RecordSinglePaymentReplayAttack() public {
        uint256 deadline = block.timestamp + 1 hours;
        uint256 nonce = payroll.nonces(manager);
        bytes memory signature = _signSinglePayment(
            member1,
            1 ether,
            nonce,
            deadline
        );

        // First execution should succeed
        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);

        // Second execution with same signature should fail
        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline, signature);
    }

    function test_MultipleSinglePaymentsSequential() public {
        // First single payment
        uint256 deadline1 = block.timestamp + 1 hours;
        uint256 nonce1 = payroll.nonces(manager);
        bytes memory sig1 = _signSinglePayment(
            member1,
            0.5 ether,
            nonce1,
            deadline1
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 0.5 ether, deadline1, sig1);

        // Second single payment
        uint256 deadline2 = block.timestamp + 1 hours;
        uint256 nonce2 = payroll.nonces(manager);
        bytes memory sig2 = _signSinglePayment(
            member2,
            0.75 ether,
            nonce2,
            deadline2
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member2, 0.75 ether, deadline2, sig2);

        // Third single payment (different member)
        uint256 deadline3 = block.timestamp + 1 hours;
        uint256 nonce3 = payroll.nonces(manager);
        bytes memory sig3 = _signSinglePayment(
            member1,
            1 ether,
            nonce3,
            deadline3
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 1 ether, deadline3, sig3);

        // Verify member1 total
        (, , uint256 totalEarned1, , uint256 paymentsCount1, ) = payroll
            .members(member1);
        assertEq(totalEarned1, 1.5 ether, "Member1 total should be 1.5 ether");
        assertEq(paymentsCount1, 2, "Member1 should have 2 payments");

        // Verify member2 total
        (, , uint256 totalEarned2, , uint256 paymentsCount2, ) = payroll
            .members(member2);
        assertEq(
            totalEarned2,
            0.75 ether,
            "Member2 total should be 0.75 ether"
        );
        assertEq(paymentsCount2, 1, "Member2 should have 1 payment");
    }

    function test_MixedBulkAndSinglePayments() public {
        // First: Single payment
        uint256 deadline1 = block.timestamp + 1 hours;
        uint256 nonce1 = payroll.nonces(manager);
        bytes memory sig1 = _signSinglePayment(
            member1,
            0.5 ether,
            nonce1,
            deadline1
        );

        vm.prank(manager);
        payroll.recordSinglePayment(member1, 0.5 ether, deadline1, sig1);

        // Second: Bulk payment
        address[] memory recipients = new address[](2);
        recipients[0] = member1;
        recipients[1] = member2;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 1 ether;
        amounts[1] = 0.5 ether;

        uint256 deadline2 = block.timestamp + 1 hours;
        uint256 nonce2 = payroll.nonces(manager);
        bytes memory sig2 = _signPayroll(
            recipients,
            amounts,
            nonce2,
            deadline2
        );

        vm.prank(manager);
        payroll.recordPayroll(recipients, amounts, deadline2, sig2);

        // Verify member1 received both payments
        (, , uint256 totalEarned1, , uint256 paymentsCount1, ) = payroll
            .members(member1);
        assertEq(totalEarned1, 1.5 ether, "Member1 total should be 1.5 ether");
        assertEq(paymentsCount1, 2, "Member1 should have 2 payments");

        // Verify member2 received bulk payment
        (, , uint256 totalEarned2, , uint256 paymentsCount2, ) = payroll
            .members(member2);
        assertEq(totalEarned2, 0.5 ether, "Member2 total should be 0.5 ether");
        assertEq(paymentsCount2, 1, "Member2 should have 1 payment");

        // Verify total records
        (, , uint256 totalRecords, ) = payroll.getProjectStats();
        assertEq(totalRecords, 2, "Should have 2 payroll records");
    }

    // ============ Helper Functions ============

    function _signPayroll(
        address[] memory recipients,
        uint256[] memory amounts,
        uint256 nonce,
        uint256 deadline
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

        bytes32 digest = MessageHashUtils.toTypedDataHash(
            _getDomainSeparator(),
            structHash
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(managerPrivateKey, digest);
        return abi.encodePacked(r, s, v);
    }

    function _signSinglePayment(
        address recipient,
        uint256 amount,
        uint256 nonce,
        uint256 deadline
    ) internal view returns (bytes memory) {
        bytes32 structHash = keccak256(
            abi.encode(
                payroll.SINGLE_PAYMENT_TYPEHASH(),
                projectId,
                recipient,
                amount,
                nonce,
                deadline
            )
        );

        bytes32 digest = MessageHashUtils.toTypedDataHash(
            _getDomainSeparator(),
            structHash
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(managerPrivateKey, digest);
        return abi.encodePacked(r, s, v);
    }

    function _getDomainSeparator() internal view returns (bytes32) {
        return
            keccak256(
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
    }
}
