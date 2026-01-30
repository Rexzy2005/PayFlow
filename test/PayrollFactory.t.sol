// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PayrollFactory} from "../contracts/PayrollFactory.sol";
import {Payroll} from "../contracts/Payroll.sol";

/**
 * @title PayrollFactoryTest
 * @notice Comprehensive tests for the PayrollFactory contract
 */
contract PayrollFactoryTest is Test {
    PayrollFactory public factory;

    address public deployer = address(this);
    address public manager1 = makeAddr("manager1");
    address public manager2 = makeAddr("manager2");
    address public member1 = makeAddr("member1");
    address public member2 = makeAddr("member2");
    address public member3 = makeAddr("member3");

    // Events to test
    event PayrollCreated(
        uint256 indexed projectId,
        address indexed payrollContract,
        address indexed creator,
        string name
    );

    function setUp() public {
        factory = new PayrollFactory();

        // Fund test accounts
        vm.deal(manager1, 100 ether);
        vm.deal(manager2, 100 ether);
        vm.deal(member1, 10 ether);
        vm.deal(member2, 10 ether);
        vm.deal(member3, 10 ether);
    }

    // ============ Deployment Tests ============

    function test_Deployment() public view {
        assertNotEq(
            factory.PAYROLL_IMPLEMENTATION(),
            address(0),
            "Implementation should be deployed"
        );
        assertEq(
            factory.projectIdCounter(),
            0,
            "Project counter should start at 0"
        );
        assertTrue(
            factory.hasRole(factory.DEFAULT_ADMIN_ROLE(), deployer),
            "Deployer should have admin role"
        );
    }

    // ============ Project Creation Tests ============

    function test_CreatePayroll() public {
        vm.prank(manager1);

        address[] memory members = new address[](0);
        uint256[] memory salaries = new uint256[](0);

        (uint256 projectId, ) = factory.createPayroll(
            "Test Project",
            members,
            salaries
        );

        assertEq(projectId, 1, "First project ID should be 1");
        assertNotEq(
            factory.payrollContracts(projectId),
            address(0),
            "Payroll contract should exist"
        );

        PayrollFactory.ProjectInfo memory info = _getProjectInfo(projectId);
        assertEq(info.name, "Test Project", "Project name should match");
        assertEq(info.creator, manager1, "Creator should be manager1");
        assertTrue(info.isActive, "Project should be active");
    }

    function test_CreatePayrollWithMembers() public {
        vm.prank(manager1);

        address[] memory members = new address[](2);
        members[0] = member1;
        members[1] = member2;

        uint256[] memory salaries = new uint256[](2);
        salaries[0] = 1 ether;
        salaries[1] = 0.5 ether;

        (, address payrollAddr) = factory.createPayroll(
            "Team Alpha",
            members,
            salaries
        );
        Payroll payroll = Payroll(payrollAddr);

        // Verify members were added
        (address wallet1, uint256 salary1, , , , bool isActive1) = payroll
            .members(member1);
        assertEq(wallet1, member1, "Member1 wallet should match");
        assertEq(salary1, 1 ether, "Member1 salary should be 1 ether");
        assertTrue(isActive1, "Member1 should be active");

        (address wallet2, uint256 salary2, , , , bool isActive2) = payroll
            .members(member2);
        assertEq(wallet2, member2, "Member2 wallet should match");
        assertEq(salary2, 0.5 ether, "Member2 salary should be 0.5 ether");
        assertTrue(isActive2, "Member2 should be active");
    }

    function test_CreateMultipleProjects() public {
        vm.startPrank(manager1);

        address[] memory members = new address[](0);
        uint256[] memory salaries = new uint256[](0);

        (uint256 projectId1, ) = factory.createPayroll(
            "Project 1",
            members,
            salaries
        );
        (uint256 projectId2, ) = factory.createPayroll(
            "Project 2",
            members,
            salaries
        );
        (uint256 projectId3, ) = factory.createPayroll(
            "Project 3",
            members,
            salaries
        );

        vm.stopPrank();

        assertEq(projectId1, 1);
        assertEq(projectId2, 2);
        assertEq(projectId3, 3);
        assertEq(factory.projectIdCounter(), 3);

        // Check manager's projects
        uint256[] memory managerProjects = factory.getProjectsForManager(
            manager1
        );
        assertEq(managerProjects.length, 3, "Manager should have 3 projects");
    }

    function testFail_CreatePayrollEmptyName() public {
        vm.prank(manager1);

        address[] memory members = new address[](0);
        uint256[] memory salaries = new uint256[](0);

        factory.createPayroll("", members, salaries);
    }

    function testFail_CreatePayrollArrayMismatch() public {
        vm.prank(manager1);

        address[] memory members = new address[](2);
        members[0] = member1;
        members[1] = member2;

        uint256[] memory salaries = new uint256[](1);
        salaries[0] = 1 ether;

        factory.createPayroll("Test", members, salaries);
    }

    // ============ Project Query Tests ============

    function test_GetProjectsForManager() public {
        vm.prank(manager1);
        address[] memory members = new address[](0);
        uint256[] memory salaries = new uint256[](0);
        factory.createPayroll("Project A", members, salaries);

        vm.prank(manager1);
        factory.createPayroll("Project B", members, salaries);

        vm.prank(manager2);
        factory.createPayroll("Project C", members, salaries);

        uint256[] memory manager1Projects = factory.getProjectsForManager(
            manager1
        );
        uint256[] memory manager2Projects = factory.getProjectsForManager(
            manager2
        );

        assertEq(manager1Projects.length, 2, "Manager1 should have 2 projects");
        assertEq(manager2Projects.length, 1, "Manager2 should have 1 project");
    }

    function test_GetProjectsForMember() public {
        // Create project with member1
        vm.prank(manager1);
        address[] memory members1 = new address[](1);
        members1[0] = member1;
        uint256[] memory salaries1 = new uint256[](1);
        salaries1[0] = 1 ether;
        factory.createPayroll("Project A", members1, salaries1);

        // Create another project with member1
        vm.prank(manager2);
        address[] memory members2 = new address[](2);
        members2[0] = member1;
        members2[1] = member2;
        uint256[] memory salaries2 = new uint256[](2);
        salaries2[0] = 0.8 ether;
        salaries2[1] = 0.5 ether;
        factory.createPayroll("Project B", members2, salaries2);

        uint256[] memory member1Projects = factory.getProjectsForMember(
            member1
        );
        uint256[] memory member2Projects = factory.getProjectsForMember(
            member2
        );

        assertEq(member1Projects.length, 2, "Member1 should be in 2 projects");
        assertEq(member2Projects.length, 1, "Member2 should be in 1 project");
    }

    // ============ Event Tests ============

    function test_EmitPayrollCreated() public {
        address[] memory members = new address[](0);
        uint256[] memory salaries = new uint256[](0);

        vm.prank(manager1);

        // We can't predict the exact payroll address, so we just check the event is emitted
        vm.expectEmit(true, false, true, true);
        emit PayrollCreated(1, address(0), manager1, "Event Test Project");

        factory.createPayroll("Event Test Project", members, salaries);
    }

    // ============ Helper Functions ============

    function _getProjectInfo(
        uint256 projectId
    ) internal view returns (PayrollFactory.ProjectInfo memory) {
        (
            uint256 id,
            string memory name,
            address payrollContract,
            address creator,
            uint256 createdAt,
            bool isActive
        ) = factory.projectInfo(projectId);

        return
            PayrollFactory.ProjectInfo({
                projectId: id,
                name: name,
                payrollContract: payrollContract,
                creator: creator,
                createdAt: createdAt,
                isActive: isActive
            });
    }
}
