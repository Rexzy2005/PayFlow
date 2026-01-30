// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {PayrollFactory} from "../contracts/PayrollFactory.sol";

/**
 * @title DeployPayrollFactory
 * @notice Deployment script for PayrollFactory contract
 * @dev
 * DEPLOYMENT COMMANDS:
 *
 * Local Anvil (start anvil first with `anvil`):
 *   forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactoryAnvil --rpc-url http://127.0.0.1:8545 --broadcast
 *
 * Sepolia Testnet:
 *   forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactory --rpc-url $SEPOLIA_RPC_URL --broadcast --verify
 *
 * Mainnet:
 *   forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactory --rpc-url $MAINNET_RPC_URL --broadcast --verify
 *
 * With verification:
 *   Add --etherscan-api-key $ETHERSCAN_API_KEY
 *
 * Dry run (simulation):
 *   Remove --broadcast flag
 */
contract DeployPayrollFactory is Script {
    function setUp() public {}

    function run() public returns (PayrollFactory) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("=====================================================");
        console.log("        PayFlow Factory Deployment");
        console.log("=====================================================");
        console.log("Deployer:     ", deployer);
        console.log("Chain ID:     ", block.chainid);
        console.log("Balance:      ", deployer.balance / 1e18, "ETH");
        console.log("-----------------------------------------------------");

        vm.startBroadcast(deployerPrivateKey);

        // Deploy PayrollFactory (this also deploys the Payroll implementation)
        PayrollFactory factory = new PayrollFactory();

        vm.stopBroadcast();

        // Log deployment info
        console.log("");
        console.log("DEPLOYMENT SUCCESSFUL!");
        console.log("-----------------------------------------------------");
        console.log("PayrollFactory:        ", address(factory));
        console.log(
            "Payroll Implementation:",
            factory.PAYROLL_IMPLEMENTATION()
        );
        console.log("=====================================================");
        console.log("");
        console.log("Next steps:");
        console.log(
            "1. Update src/lib/contract.ts with the new factory address"
        );
        console.log("2. Verify on Etherscan if not already done");
        console.log("");

        return factory;
    }
}

/**
 * @title DeployPayrollFactoryAnvil
 * @notice Deployment script specifically for local Anvil testing
 * @dev Run with: forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactoryAnvil --rpc-url http://127.0.0.1:8545 --broadcast
 */
contract DeployPayrollFactoryAnvil is Script {
    // Anvil's default test private key #0
    uint256 constant ANVIL_PRIVATE_KEY =
        0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;

    function run() public returns (PayrollFactory) {
        address deployer = vm.addr(ANVIL_PRIVATE_KEY);

        console.log("=====================================================");
        console.log("   PayFlow Factory - Anvil Local Deployment");
        console.log("=====================================================");
        console.log("Deployer:", deployer);
        console.log("-----------------------------------------------------");

        vm.startBroadcast(ANVIL_PRIVATE_KEY);

        PayrollFactory factory = new PayrollFactory();

        vm.stopBroadcast();

        console.log("");
        console.log("DEPLOYMENT SUCCESSFUL!");
        console.log("-----------------------------------------------------");
        console.log("PayrollFactory:        ", address(factory));
        console.log(
            "Payroll Implementation:",
            factory.PAYROLL_IMPLEMENTATION()
        );
        console.log("=====================================================");

        return factory;
    }
}

/**
 * @title DeployPayrollFactorySepolia
 * @notice Deployment script specifically for Sepolia testnet
 * @dev Run with: forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactorySepolia --rpc-url $SEPOLIA_RPC_URL --broadcast --verify --etherscan-api-key $ETHERSCAN_API_KEY
 */
contract DeployPayrollFactorySepolia is Script {
    function run() public returns (PayrollFactory) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("=====================================================");
        console.log("   PayFlow Factory - Sepolia Testnet Deployment");
        console.log("=====================================================");
        console.log("Deployer:     ", deployer);
        console.log("Chain ID:     ", block.chainid);
        console.log("Balance:      ", deployer.balance / 1e18, "ETH");

        require(
            block.chainid == 11155111,
            "Not Sepolia! Chain ID should be 11155111"
        );
        require(
            deployer.balance > 0.01 ether,
            "Insufficient balance for deployment"
        );

        console.log("-----------------------------------------------------");

        vm.startBroadcast(deployerPrivateKey);

        PayrollFactory factory = new PayrollFactory();

        vm.stopBroadcast();

        console.log("");
        console.log("DEPLOYMENT SUCCESSFUL!");
        console.log("-----------------------------------------------------");
        console.log("PayrollFactory:        ", address(factory));
        console.log(
            "Payroll Implementation:",
            factory.PAYROLL_IMPLEMENTATION()
        );
        console.log("=====================================================");
        console.log("");
        console.log("Etherscan URL:");
        console.log("https://sepolia.etherscan.io/address/", address(factory));
        console.log("");

        return factory;
    }
}
