# ===========================================
# PayFlow - Foundry Makefile
# ===========================================

-include .env

# Default target
.PHONY: all test clean deploy anvil

all: clean install build

# ===========================================
# Setup & Dependencies
# ===========================================

install:
	forge install foundry-rs/forge-std --no-commit
	forge install OpenZeppelin/openzeppelin-contracts --no-commit

update:
	forge update

# ===========================================
# Build & Compile
# ===========================================

build:
	forge build

clean:
	forge clean

# ===========================================
# Testing
# ===========================================

test:
	forge test -vvv

test-factory:
	forge test --match-contract PayrollFactoryTest -vvv

test-payroll:
	forge test --match-contract PayrollTest -vvv

test-integration:
	forge test --match-contract IntegrationTest -vvv

test-gas:
	forge test --gas-report

coverage:
	forge coverage

snapshot:
	forge snapshot

# ===========================================
# Local Development (Anvil)
# ===========================================

anvil:
	anvil --block-time 1

# Deploy to local Anvil
deploy-anvil:
	forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactoryAnvil \
		--rpc-url http://127.0.0.1:8545 \
		--broadcast \
		-vvvv

# Create a project on local Anvil
create-project-anvil:
	FACTORY_ADDRESS=$(FACTORY_ADDRESS) \
	PROJECT_NAME="Test Project" \
	forge script script/CreateProject.s.sol:CreateProject \
		--rpc-url http://127.0.0.1:8545 \
		--broadcast \
		-vvvv

# ===========================================
# Testnet Deployments
# ===========================================

deploy-sepolia:
	forge script script/DeployPayrollFactory.s.sol:DeployPayrollFactory \
		--rpc-url $(SEPOLIA_RPC_URL) \
		--broadcast \
		--verify \
		--etherscan-api-key $(ETHERSCAN_API_KEY) \
		-vvvv

# ===========================================
# Utilities
# ===========================================

format:
	forge fmt

lint:
	forge fmt --check

slither:
	slither .

# Show contract sizes
sizes:
	forge build --sizes

# Generate ABI files
abi:
	forge build
	@echo "ABIs generated in out/ directory"
	@echo "PayrollFactory ABI: out/PayrollFactory.sol/PayrollFactory.json"
	@echo "Payroll ABI: out/Payroll.sol/Payroll.json"

# ===========================================
# Help
# ===========================================

help:
	@echo "PayFlow Foundry Commands:"
	@echo ""
	@echo "  Setup:"
	@echo "    make install          - Install dependencies (forge-std, openzeppelin)"
	@echo "    make update           - Update dependencies"
	@echo ""
	@echo "  Build:"
	@echo "    make build            - Compile contracts"
	@echo "    make clean            - Clean build artifacts"
	@echo ""
	@echo "  Test:"
	@echo "    make test             - Run all tests"
	@echo "    make test-factory     - Run PayrollFactory tests"
	@echo "    make test-payroll     - Run Payroll tests"
	@echo "    make test-integration - Run integration tests"
	@echo "    make test-gas         - Run tests with gas report"
	@echo "    make coverage         - Generate coverage report"
	@echo ""
	@echo "  Local Development:"
	@echo "    make anvil            - Start local Anvil node"
	@echo "    make deploy-anvil     - Deploy to local Anvil"
	@echo ""
	@echo "  Deployment:"
	@echo "    make deploy-sepolia   - Deploy to Sepolia testnet"
	@echo ""
	@echo "  Utilities:"
	@echo "    make format           - Format code"
	@echo "    make sizes            - Show contract sizes"
	@echo "    make abi              - Generate ABI files"
