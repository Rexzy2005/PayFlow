// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {PayrollFactory} from "../contracts/PayrollFactory.sol";

/**
 * @title CreateProject
 * @notice Script to create a new payroll project via the factory
 * @dev Run with: forge script script/CreateProject.s.sol --rpc-url $RPC_URL --broadcast
 */
contract CreateProject is Script {
    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address factoryAddress = vm.envAddress("FACTORY_ADDRESS");
        string memory projectName = vm.envOr(
            "PROJECT_NAME",
            string("My Payroll Project")
        );

        address deployer = vm.addr(deployerPrivateKey);
        PayrollFactory factory = PayrollFactory(factoryAddress);

        console.log("===========================================");
        console.log("Creating New Payroll Project");
        console.log("===========================================");
        console.log("Factory:", factoryAddress);
        console.log("Creator:", deployer);
        console.log("Project Name:", projectName);
        console.log("-------------------------------------------");

        // Prepare initial members (empty for now, can be added later)
        address[] memory initialMembers = new address[](0);
        uint256[] memory initialSalaries = new uint256[](0);

        vm.startBroadcast(deployerPrivateKey);

        (uint256 projectId, address payrollContract) = factory.createPayroll(
            projectName,
            initialMembers,
            initialSalaries
        );

        vm.stopBroadcast();

        console.log("Project Created Successfully!");
        console.log("Project ID:", projectId);
        console.log("Payroll Contract:", payrollContract);
        console.log("===========================================");
    }
}

/**
 * @title CreateProjectWithMembers
 * @notice Script to create a project with initial team members
 */
contract CreateProjectWithMembers is Script {
    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address factoryAddress = vm.envAddress("FACTORY_ADDRESS");

        PayrollFactory factory = PayrollFactory(factoryAddress);

        console.log("Creating Project with Initial Members...");

        // Example: 2 team members with 0.5 ETH and 0.3 ETH monthly salaries
        address[] memory members = new address[](2);
        members[0] = address(0x70997970C51812dc3A010C7d01b50e0d17dc79C8); // Anvil account #1
        members[1] = address(0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC); // Anvil account #2

        uint256[] memory salaries = new uint256[](2);
        salaries[0] = 0.5 ether;
        salaries[1] = 0.3 ether;

        vm.startBroadcast(deployerPrivateKey);

        (uint256 projectId, address payrollContract) = factory.createPayroll(
            "Dev Team Alpha",
            members,
            salaries
        );

        vm.stopBroadcast();

        console.log("Project ID:", projectId);
        console.log("Payroll Contract:", payrollContract);
    }
}
