# PayFlow v2.0 Architecture Documentation

## Overview

PayFlow v2.0 is a complete refactor of the original PayFlow system, transitioning from a single custodial contract model to a **non-custodial, multi-project system** using the **Factory Contract Pattern** with **Role-Based Access Control (RBAC)**.

## Key Changes from v1.0

| Feature            | v1.0 (Old)                       | v2.0 (New)                                                   |
| ------------------ | -------------------------------- | ------------------------------------------------------------ |
| Fund Model         | Custodial (contract holds funds) | Non-custodial (wallet holds funds)                           |
| Contract Structure | Single PayrollContract           | Factory + per-project Payroll contracts                      |
| Access Control     | Owner-only                       | RBAC with MANAGER_ROLE and MEMBER_ROLE                       |
| Multi-project      | ❌ Not supported                 | ✅ One wallet can have different roles in different projects |
| Payment Proofs     | ❌ None                          | ✅ ERC-1155 soulbound tokens                                 |
| Signing            | Direct transactions              | EIP-712 typed data signing                                   |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PayFlow v2.0 System                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   ┌─────────────────────────────────────────────────────────────┐  │
│   │                    PayrollFactory.sol                        │  │
│   │  - Deploys isolated Payroll contracts via EIP-1167 clones   │  │
│   │  - Tracks all projects and their contracts                   │  │
│   │  - Maps managers/members to their projects                   │  │
│   │  - Registry for project discovery                            │  │
│   └─────────────────────────────────────────────────────────────┘  │
│                              │                                      │
│           ┌──────────────────┼──────────────────┐                  │
│           ▼                  ▼                  ▼                  │
│   ┌───────────────┐  ┌───────────────┐  ┌───────────────┐        │
│   │  Payroll #1   │  │  Payroll #2   │  │  Payroll #3   │        │
│   │  (Team A)     │  │  (Team B)     │  │  (DAO X)      │        │
│   │               │  │               │  │               │        │
│   │ - RBAC roles  │  │ - RBAC roles  │  │ - RBAC roles  │        │
│   │ - ERC-1155    │  │ - ERC-1155    │  │ - ERC-1155    │        │
│   │ - EIP-712     │  │ - EIP-712     │  │ - EIP-712     │        │
│   └───────────────┘  └───────────────┘  └───────────────┘        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Smart Contracts

### 1. PayrollFactory.sol

The factory contract responsible for deploying and tracking all project-specific Payroll contracts.

**Key Features:**

- Uses EIP-1167 minimal proxy pattern for gas-efficient deployments
- Maintains registry of all projects
- Tracks manager → projects and member → projects mappings
- Emits events for off-chain indexing

**Main Functions:**

```solidity
function createPayroll(
    string memory name,
    address[] memory managers,
    address[] memory members,
    uint256[] memory salaries
) external returns (address payrollAddress)

function getProjectsForManager(address manager) external view returns (uint256[] memory)
function getProjectsForMember(address member) external view returns (uint256[] memory)
function getProjectInfo(uint256 projectId) external view returns (ProjectInfo memory)
```

### 2. Payroll.sol

Individual payroll contracts deployed per project with full RBAC and payment proof capabilities.

**Key Features:**

- OpenZeppelin AccessControl for role management
- ERC-1155 for soulbound payment proof tokens
- EIP-712 for typed data signing
- ReentrancyGuard for security
- Initializable for proxy pattern support

**Roles:**

```solidity
bytes32 public constant MANAGER_ROLE = keccak256("MANAGER_ROLE");
bytes32 public constant MEMBER_ROLE = keccak256("MEMBER_ROLE");
```

**Main Functions:**

```solidity
// Member management (MANAGER_ROLE only)
function addMember(address member, uint256 salary) external onlyRole(MANAGER_ROLE)
function updateMemberSalary(address member, uint256 newSalary) external onlyRole(MANAGER_ROLE)
function removeMember(address member) external onlyRole(MANAGER_ROLE)

// Payroll execution (MANAGER_ROLE only)
function recordPayroll(
    uint256 nonce,
    uint256 deadline,
    address[] memory recipients,
    uint256[] memory amounts,
    bytes memory signature
) external payable nonReentrant onlyRole(MANAGER_ROLE)

// Views
function getMemberInfo(address member) external view returns (MemberInfo memory)
function getAllMembers() external view returns (address[] memory)
function getPayrollRecord(uint256 tokenId) external view returns (PayrollRecord memory)
```

---

## Non-Custodial Model

### How It Works

1. **No Pre-funding Required**: Unlike v1.0, managers don't deposit funds into the contract
2. **Sign Intent**: Manager signs an EIP-712 typed message authorizing payroll
3. **Direct Transfers**: Funds transfer directly from manager's wallet to team members
4. **On-chain Recording**: Payment details are recorded in the contract
5. **Proof Minting**: ERC-1155 tokens are minted as soulbound payment receipts

### Flow Diagram

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Manager    │     │   Frontend   │     │   Contract   │     │   Members    │
│   Wallet     │     │   (React)    │     │   (Payroll)  │     │   Wallets    │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │                    │
       │  1. Sign EIP-712   │                    │                    │
       │<───────────────────│                    │                    │
       │                    │                    │                    │
       │  2. signature      │                    │                    │
       │───────────────────>│                    │                    │
       │                    │                    │                    │
       │  3. Transfer ETH   │                    │                    │
       │────────────────────┼────────────────────┼───────────────────>│
       │                    │                    │                    │
       │                    │ 4. recordPayroll() │                    │
       │                    │    + signature     │                    │
       │                    │───────────────────>│                    │
       │                    │                    │                    │
       │                    │                    │ 5. Verify sig      │
       │                    │                    │ 6. Mint ERC-1155   │
       │                    │                    │───────────────────>│
       │                    │                    │                    │
       │                    │ 7. PayrollRecorded │                    │
       │                    │<───────────────────│                    │
       │                    │                    │                    │
```

---

## EIP-712 Typed Data Signing

### Domain Structure

```solidity
EIP712Domain {
    string name = "PayFlow Payroll"
    string version = "2.0"
    uint256 chainId
    address verifyingContract
}
```

### Payroll Type

```solidity
Payroll {
    uint256 nonce
    uint256 deadline
    bytes32 paymentsHash  // keccak256 of recipients and amounts
}
```

### Frontend Usage

```typescript
const EIP712_TYPES = {
  Payroll: [
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
    { name: "paymentsHash", type: "bytes32" },
  ],
};

// Sign payroll intent
const signature = await signer.signTypedData(domain, EIP712_TYPES, {
  nonce,
  deadline,
  paymentsHash,
});
```

---

## ERC-1155 Payment Proofs

### Token Properties

- **Soulbound**: Transfers are disabled (overridden `_update` function)
- **Unique per Payment**: Each payment mints a new token with incrementing ID
- **Metadata**: Token ID maps to PayrollRecord with full payment details

### PayrollRecord Structure

```solidity
struct PayrollRecord {
    uint256 tokenId;
    address recipient;
    uint256 amount;
    uint256 timestamp;
    address paidBy;
    bytes32 payrollHash;
}
```

### Benefits

- Permanent on-chain proof of payment
- Easy auditing and verification
- NFT-based payment history for members
- Cannot be transferred or sold (soulbound)

---

## Role-Based Access Control

### MANAGER_ROLE

- Create/manage team members
- Update salaries
- Remove members
- Execute payroll
- Grant/revoke MEMBER_ROLE

### MEMBER_ROLE

- View own salary and payment history
- Receive payments
- Hold payment proof tokens

### Role Hierarchy

```
DEFAULT_ADMIN_ROLE (Factory only during init)
        │
        ├── MANAGER_ROLE
        │       │
        │       └── Can grant/revoke MEMBER_ROLE
        │
        └── MEMBER_ROLE
```

---

## Frontend Integration

### Web3Context API (New v2.0)

```typescript
interface Web3ContextType {
  // Connection
  isConnected: boolean;
  address: string | null;
  chainId: number | null;

  // Wallet
  walletBalance: bigint;

  // Multi-project
  managedProjects: ProjectInfo[];
  memberProjects: ProjectInfo[];
  currentProject: ProjectInfo | null;

  // Aggregated stats
  totalProjectsCount: number;
  totalMonthlyIncome: bigint;
  totalEarned: bigint;

  // Actions
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  createProject: (
    name: string,
    managers: string[],
    members: string[],
  ) => Promise<void>;
  selectProject: (projectId: bigint) => void;
  addMember: (wallet: string, salary: string) => Promise<void>;
  updateMemberSalary: (wallet: string, salary: string) => Promise<void>;
  removeMember: (wallet: string) => Promise<void>;
  signAndExecutePayroll: () => Promise<void>;
  refreshData: () => Promise<void>;

  // Loading states
  isLoading: boolean;
  isCreatingProject: boolean;
  isExecutingPayroll: boolean;
}
```

### Project Selection Flow

1. User connects wallet
2. Context loads all projects where user is manager or member
3. User selects a project from dashboard
4. All operations (add member, run payroll) operate on selected project

---

## Migration Guide from v1.0

### Contract Changes

1. Deploy PayrollFactory to network
2. Managers create new projects via factory
3. Re-add team members to new project contracts
4. No fund migration needed (non-custodial)

### Frontend Changes

1. Update contract.ts with new ABIs
2. Replace Web3Context with new multi-project version
3. Update all pages to use new context API
4. Remove deposit functionality (non-custodial)
5. Add project selection UI

### Key API Changes

```typescript
// Old v1.0
const { isOwner, contractBalance, teamMembers, runPayroll } = useWeb3();

// New v2.0
const {
  currentProject,
  walletBalance,
  managedProjects,
  signAndExecutePayroll,
} = useWeb3();
const teamMembers = currentProject?.teamMembers || [];
const isManager = currentProject?.isManager || false;
```

---

## Security Considerations

### Smart Contract Security

- ReentrancyGuard on all payable functions
- Signature verification with nonce to prevent replay
- Deadline parameter for time-bound signatures
- AccessControl for role-based permissions
- Soulbound tokens prevent transfer attacks

### Frontend Security

- EIP-712 typed data prevents signature manipulation
- Nonce tracking prevents double-execution
- Balance checks before payroll execution
- Clear user feedback on all operations

---

## Deployment

### Prerequisites

1. Solidity 0.8.19+
2. OpenZeppelin Contracts 5.x
3. Hardhat or Foundry

### Deployment Steps

1. Deploy Payroll.sol implementation (template)
2. Deploy PayrollFactory.sol with implementation address
3. Update FACTORY_CONTRACT_ADDRESS in contract.ts

### Testnet Deployment

```bash
# Using Hardhat
npx hardhat run scripts/deploy.ts --network sepolia

# Using Foundry
forge script script/Deploy.s.sol --rpc-url sepolia --broadcast
```

---

## File Structure

```
contracts/
├── PayrollFactory.sol      # Factory for deploying projects
├── Payroll.sol            # Per-project payroll contract
└── PayrollContract.sol    # Old v1.0 contract (deprecated)

src/
├── lib/
│   └── contract.ts        # ABIs, addresses, types
├── context/
│   └── Web3Context.tsx    # Multi-project state management
└── app/
    └── dashboard/
        ├── page.tsx       # Multi-project overview
        ├── team/          # Team management
        ├── payroll/       # Payroll execution
        ├── history/       # Payment records
        ├── deposit/       # Wallet info (renamed)
        └── settings/      # Project & connection settings
```

---

## Version History

- **v1.0.0**: Initial custodial single-contract system
- **v2.0.0**: Non-custodial, multi-project factory pattern with RBAC and ERC-1155 proofs
