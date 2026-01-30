# PayFlow - Foundry Setup Guide

This guide will help you set up Foundry for smart contract development, testing, and deployment.

## 1. Install Foundry

### Windows (PowerShell)

1. **Install Foundryup** (Foundry's installer):

   ```powershell
   # Open PowerShell as Administrator and run:
   Invoke-WebRequest -useb https://foundry.paradigm.xyz | Invoke-Expression
   ```

   Or download and run manually from: https://github.com/foundry-rs/foundry

2. **Alternative: Using cargo** (if you have Rust installed):

   ```powershell
   cargo install --git https://github.com/foundry-rs/foundry --profile release --locked forge cast chisel anvil
   ```

3. **Alternative: Using winget**:
   ```powershell
   winget install --id=Foundry.Foundry -e
   ```

### macOS / Linux

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

## 2. Verify Installation

After installation, restart your terminal and verify:

```bash
forge --version
cast --version
anvil --version
```

## 3. Install Dependencies

Once Foundry is installed, run these commands in the project directory:

```bash
# Install forge-std (testing library)
forge install foundry-rs/forge-std --no-commit

# Install OpenZeppelin contracts
forge install OpenZeppelin/openzeppelin-contracts --no-commit
```

## 4. Build Contracts

```bash
forge build
```

## 5. Run Tests

```bash
# Run all tests
forge test -vvv

# Run specific test file
forge test --match-contract PayrollFactoryTest -vvv

# Run with gas report
forge test --gas-report
```

## 6. Start Local Blockchain (Anvil)

```bash
# Start Anvil local node
anvil

# Or with specific options
anvil --block-time 1 --accounts 10
```

Anvil will display 10 test accounts with private keys and 10,000 ETH each.

## 7. Deploy to Local Anvil

In a new terminal (while Anvil is running):

```bash
forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactoryAnvil --rpc-url http://127.0.0.1:8545 --broadcast -vvvv
```

## 8. Deploy to Testnet (Sepolia)

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your values:
   - `PRIVATE_KEY` - Your deployer wallet private key
   - `SEPOLIA_RPC_URL` - Alchemy/Infura Sepolia RPC URL
   - `ETHERSCAN_API_KEY` - For contract verification

3. Deploy:
   ```bash
   forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactory --rpc-url $SEPOLIA_RPC_URL --broadcast --verify -vvvv
   ```

---

## Project Structure

```
finalProject/
├── contracts/              # Solidity source files
│   ├── Payroll.sol        # Per-project payroll contract
│   └── PayrollFactory.sol # Factory for deploying payrolls
├── script/                 # Deployment scripts
│   ├── DeployPayrollFactory.s.sol
│   └── CreateProject.s.sol
├── test/                   # Test files
│   ├── PayrollFactory.t.sol
│   ├── Payroll.t.sol
│   └── Integration.t.sol
├── lib/                    # Dependencies (auto-generated)
├── out/                    # Compiled artifacts (auto-generated)
├── foundry.toml           # Foundry configuration
├── Makefile               # Common commands
└── .env.example           # Environment template
```

## Useful Commands

| Command            | Description                  |
| ------------------ | ---------------------------- |
| `forge build`      | Compile contracts            |
| `forge test`       | Run tests                    |
| `forge test -vvvv` | Run tests with max verbosity |
| `forge coverage`   | Generate coverage report     |
| `forge fmt`        | Format Solidity code         |
| `forge snapshot`   | Create gas snapshot          |
| `anvil`            | Start local blockchain       |
| `cast call`        | Read from contracts          |
| `cast send`        | Write to contracts           |

## Anvil Default Accounts

Anvil provides 10 pre-funded accounts. The first one is commonly used for deployment:

| Account | Address                                    | Private Key                                                        |
| ------- | ------------------------------------------ | ------------------------------------------------------------------ |
| #0      | 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 | 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 |
| #1      | 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 | 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d |
| #2      | 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC | 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a |

⚠️ **NEVER use these keys on mainnet!** They are public test keys.

---

## Troubleshooting

### "forge not found"

- Restart your terminal after installing Foundry
- Ensure `~/.foundry/bin` is in your PATH

### Compilation errors

- Run `forge install` to ensure dependencies are installed
- Check `foundry.toml` remappings match your imports

### Test failures

- Use `-vvvv` flag for detailed stack traces
- Check that Anvil accounts match test addresses
