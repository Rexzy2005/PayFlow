# How PayFlow Works - Complete Technical Guide

This document explains the entire PayFlow Web3 Payroll Platform in detail, covering architecture, smart contracts, frontend, and user flows.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture Overview](#2-architecture-overview)
3. [Smart Contract Deep Dive](#3-smart-contract-deep-dive)
4. [Frontend Structure](#4-frontend-structure)
5. [Web3 Integration](#5-web3-integration)
6. [User Flows](#6-user-flows)
7. [Key Components Explained](#7-key-components-explained)
8. [Data Flow](#8-data-flow)
9. [Security Considerations](#9-security-considerations)
10. [Deployment Guide](#10-deployment-guide)

---

## 1. Project Overview

### What is PayFlow?

PayFlow is a **decentralized payroll management system** that allows organizations (DAOs, Web3 teams) to:

- Store funds in a smart contract
- Register team members with wallet addresses
- Set monthly salaries in ETH/cryptocurrency
- Execute payroll with a single transaction
- Track all payments transparently on-chain

### Why Blockchain?

| Traditional Payroll          | PayFlow (Web3)                      |
| ---------------------------- | ----------------------------------- |
| Requires bank intermediaries | Direct wallet-to-wallet transfers   |
| Trust the company to pay     | Smart contract guarantees execution |
| Opaque records               | Fully transparent on blockchain     |
| Manual processing            | One-click automated payments        |
| Geographic limitations       | Works globally, 24/7                |

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER'S BROWSER                          │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐ │
│  │   Next.js   │    │  React UI   │    │   Framer Motion     │ │
│  │  App Router │    │ Components  │    │    Animations       │ │
│  └──────┬──────┘    └──────┬──────┘    └─────────────────────┘ │
│         │                  │                                    │
│         └────────┬─────────┘                                    │
│                  ▼                                              │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Web3Context (React Context)                 │   │
│  │  - Wallet connection state                               │   │
│  │  - Contract interactions                                 │   │
│  │  - Team members data                                     │   │
│  │  - Payroll state                                         │   │
│  └─────────────────────────┬───────────────────────────────┘   │
│                            │                                    │
│                            ▼                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    ethers.js Library                     │   │
│  │  - BrowserProvider (connects to MetaMask)                │   │
│  │  - Contract instance (ABI + Address)                     │   │
│  │  - Transaction handling                                  │   │
│  └─────────────────────────┬───────────────────────────────┘   │
└────────────────────────────┼────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                        MetaMask Wallet                          │
│  - Signs transactions                                           │
│  - Manages private keys                                         │
│  - Connects to Ethereum network                                 │
└─────────────────────────────┬───────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Ethereum Blockchain                          │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              PayrollContract.sol                         │   │
│  │  ┌─────────────────┐  ┌─────────────────────────────┐   │   │
│  │  │ State Variables │  │        Functions            │   │   │
│  │  │ - owner         │  │ - addTeamMember()           │   │   │
│  │  │ - members[]     │  │ - updateSalary()            │   │   │
│  │  │ - balances      │  │ - removeTeamMember()        │   │   │
│  │  │ - lastPayroll   │  │ - executePayroll()          │   │   │
│  │  └─────────────────┘  │ - withdraw()                │   │   │
│  │                       └─────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Smart Contract Deep Dive

### Location: `contracts/PayrollContract.sol`

### 3.1 Core Data Structures

```solidity
// Each team member's information
struct TeamMember {
    address wallet;      // Their Ethereum address (receives payments)
    uint256 salary;      // Monthly salary in wei (1 ETH = 10^18 wei)
    uint256 lastPaid;    // Timestamp of last payment
    bool isActive;       // Can be deactivated without deleting
}

// Storage
mapping(address => TeamMember) public members;  // Quick lookup by address
address[] public memberAddresses;               // List for iteration
```

### 3.2 Key Functions Explained

#### **Adding a Team Member**

```solidity
function addTeamMember(address _wallet, uint256 _salary) external onlyOwner {
    // Security checks
    require(_wallet != address(0), "Invalid wallet address");
    require(_salary > 0, "Salary must be greater than 0");
    require(!members[_wallet].isActive, "Member already exists");

    // Store the member
    members[_wallet] = TeamMember({
        wallet: _wallet,
        salary: _salary,
        lastPaid: 0,
        isActive: true
    });

    // Add to array for iteration
    memberAddresses.push(_wallet);

    // Emit event (frontend listens to this)
    emit TeamMemberAdded(_wallet, _salary);
}
```

**What happens:**

1. Only the owner can call this (enforced by `onlyOwner` modifier)
2. Validates the inputs
3. Creates a new TeamMember struct
4. Stores it in the mapping
5. Emits an event that the frontend can detect

#### **Executing Payroll**

```solidity
function executePayroll() external onlyOwner nonReentrant {
    // Check cooldown period (prevent double payments)
    require(
        block.timestamp >= lastPayrollTimestamp + payrollInterval || lastPayrollTimestamp == 0,
        "Payroll cooldown not passed"
    );

    // Ensure we have enough funds
    uint256 totalAmount = getTotalPayrollAmount();
    require(address(this).balance >= totalAmount, "Insufficient contract balance");

    uint256 recipientCount = 0;

    // Loop through all members
    for (uint256 i = 0; i < memberAddresses.length; i++) {
        address memberWallet = memberAddresses[i];
        TeamMember storage member = members[memberWallet];

        if (member.isActive && member.salary > 0) {
            // Transfer salary to member
            (bool success, ) = payable(memberWallet).call{value: member.salary}("");
            require(success, "Transfer failed");

            // Update last paid timestamp
            member.lastPaid = block.timestamp;
            recipientCount++;
        }
    }

    // Record this payroll execution
    lastPayrollTimestamp = block.timestamp;

    // Emit event for frontend
    emit PayrollExecuted(block.timestamp, totalAmount, recipientCount);
}
```

**What happens:**

1. Checks if enough time has passed since last payroll
2. Calculates total amount needed
3. Verifies contract has enough ETH
4. Loops through each active member
5. Transfers their salary directly to their wallet
6. Records the timestamp
7. Emits an event

### 3.3 Security Features

| Feature             | How It Works                                                                |
| ------------------- | --------------------------------------------------------------------------- |
| **ReentrancyGuard** | Prevents attackers from calling `executePayroll` recursively to drain funds |
| **onlyOwner**       | Restricts sensitive functions to contract deployer                          |
| **Time Lock**       | 30-day cooldown between payroll executions                                  |
| **Balance Check**   | Verifies funds before attempting transfers                                  |

---

## 4. Frontend Structure

### Directory Layout

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (providers, fonts)
│   ├── page.tsx                  # Landing page (/)
│   ├── globals.css               # Global styles
│   └── dashboard/                # Dashboard routes
│       ├── layout.tsx            # Dashboard layout (sidebar)
│       ├── page.tsx              # Overview (/dashboard)
│       ├── team/page.tsx         # Team members (/dashboard/team)
│       ├── payroll/page.tsx      # Run payroll (/dashboard/payroll)
│       ├── deposit/page.tsx      # Deposit funds (/dashboard/deposit)
│       ├── history/page.tsx      # Transaction history (/dashboard/history)
│       └── settings/page.tsx     # Settings (/dashboard/settings)
│
├── components/
│   ├── ui/                       # Reusable UI components
│   │   ├── Button.tsx            # Animated button with variants
│   │   ├── Card.tsx              # Glass-morphism cards
│   │   ├── Input.tsx             # Styled input fields
│   │   ├── Modal.tsx             # Dialog/popup component
│   │   ├── Badge.tsx             # Status badges
│   │   └── Skeleton.tsx          # Loading placeholders
│   │
│   ├── landing/                  # Landing page sections
│   │   ├── Navbar.tsx            # Top navigation
│   │   ├── HeroSection.tsx       # Main hero with animations
│   │   ├── HowItWorks.tsx        # 3-step explanation
│   │   ├── Features.tsx          # Feature cards grid
│   │   ├── Security.tsx          # Security explanation
│   │   ├── CTA.tsx               # Call to action
│   │   └── Footer.tsx            # Site footer
│   │
│   └── dashboard/                # Dashboard components
│       ├── DashboardLayout.tsx   # Sidebar + topbar layout
│       └── ConnectWalletPrompt.tsx # Shown when not connected
│
├── context/
│   └── Web3Context.tsx           # All Web3 state management
│
└── lib/
    ├── contract.ts               # ABI and contract address
    └── utils.ts                  # Helper functions
```

### 4.1 How Pages Work

Each page in `/app/dashboard/` is a **React Server Component** by default, but we use `'use client'` directive to make them client components (needed for hooks like `useWeb3`).

```tsx
// Example: /app/dashboard/team/page.tsx
"use client"; // Makes this a client component

import { useWeb3 } from "@/context/Web3Context";

export default function TeamMembersPage() {
  // Access Web3 state
  const { teamMembers, addTeamMember, isOwner } = useWeb3();

  // Render UI based on state
  return (
    <div>
      {teamMembers.map((member) => (
        <MemberCard key={member.wallet} member={member} />
      ))}
    </div>
  );
}
```

---

## 5. Web3 Integration

### Location: `src/context/Web3Context.tsx`

This is the **heart of the Web3 functionality**. It's a React Context that provides all blockchain-related state and functions.

### 5.1 Connection Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User      │     │   Frontend  │     │  MetaMask   │     │  Blockchain │
│   Clicks    │────▶│   Calls     │────▶│   Prompts   │────▶│   Returns   │
│   Connect   │     │   connect() │     │   User      │     │   Address   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

**Code Walkthrough:**

```typescript
const connectWallet = async () => {
  // 1. Check if MetaMask is installed
  if (typeof window === "undefined" || !window.ethereum) {
    toast.error("Please install MetaMask");
    return;
  }

  // 2. Create a provider (connection to Ethereum)
  const browserProvider = new BrowserProvider(window.ethereum);

  // 3. Request account access (MetaMask popup appears)
  const accounts = await browserProvider.send("eth_requestAccounts", []);

  // 4. Get network info
  const network = await browserProvider.getNetwork();

  // 5. Get signer (for signing transactions)
  const walletSigner = await browserProvider.getSigner();

  // 6. Create contract instance
  const payrollContract = new Contract(
    PAYROLL_CONTRACT_ADDRESS, // The deployed contract address
    PAYROLL_CONTRACT_ABI, // The contract's interface
    walletSigner, // To sign transactions
  );

  // 7. Store everything in state
  setProvider(browserProvider);
  setSigner(walletSigner);
  setAddress(accounts[0]);
  setContract(payrollContract);
  setIsConnected(true);

  // 8. Fetch initial data from contract
  await fetchContractData(payrollContract, accounts[0], browserProvider);
};
```

### 5.2 Reading Data from Contract

```typescript
const fetchContractData = async (contract, userAddress, provider) => {
  // Get contract balance (how much ETH it holds)
  const balance = await provider.getBalance(PAYROLL_CONTRACT_ADDRESS);
  setContractBalance(balance);

  // Check if connected user is the owner
  const owner = await contract.owner(); // Calls the owner() function on contract
  setIsOwner(owner.toLowerCase() === userAddress.toLowerCase());

  // Get all team members
  const members = await contract.getTeamMembers(); // Calls getTeamMembers()
  setTeamMembers(members);

  // Get payroll history from events
  const filter = contract.filters.PayrollExecuted(); // Create event filter
  const events = await contract.queryFilter(filter, -10000); // Query last 10000 blocks
  setPayrollHistory(events);
};
```

### 5.3 Writing Data (Transactions)

When you call a function that **modifies** the blockchain, it requires a transaction:

```typescript
const addTeamMember = async (wallet: string, salary: string) => {
  // Convert salary from ETH string to wei (BigInt)
  const salaryWei = ethers.parseEther(salary); // "1.5" → 1500000000000000000n

  // Call the contract function (this triggers MetaMask)
  const tx = await contract.addTeamMember(wallet, salaryWei);

  // Wait for transaction to be mined
  toast.loading("Adding team member...");
  await tx.wait(); // Waits for blockchain confirmation

  toast.success("Team member added!");

  // Refresh data to show new member
  await refreshData();
};
```

**Transaction Flow:**

```
┌─────────┐    ┌──────────┐    ┌─────────┐    ┌────────────┐    ┌────────────┐
│ Frontend│───▶│ ethers.js│───▶│MetaMask │───▶│ Ethereum   │───▶│ Contract   │
│ calls   │    │ creates  │    │ asks    │    │ Network    │    │ executes   │
│ function│    │ tx data  │    │ to sign │    │ mines tx   │    │ function   │
└─────────┘    └──────────┘    └─────────┘    └────────────┘    └────────────┘
                                    │
                                    ▼
                              User confirms
                              or rejects
```

---

## 6. User Flows

### 6.1 Owner Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           OWNER JOURNEY                                   │
└──────────────────────────────────────────────────────────────────────────┘

1. DEPLOY CONTRACT
   └─▶ Use Remix/Hardhat to deploy PayrollContract.sol
   └─▶ Your wallet becomes the owner automatically

2. CONNECT TO APP
   └─▶ Visit the app
   └─▶ Click "Connect Wallet"
   └─▶ MetaMask prompts for connection
   └─▶ App detects you're the owner → shows admin features

3. ADD TEAM MEMBERS
   └─▶ Go to Dashboard → Team Members
   └─▶ Click "Add Member"
   └─▶ Enter wallet address + monthly salary
   └─▶ Confirm transaction in MetaMask
   └─▶ Member appears in list

4. DEPOSIT FUNDS
   └─▶ Go to Dashboard → Deposit Funds
   └─▶ Enter amount of ETH
   └─▶ Confirm transaction
   └─▶ Contract balance increases

5. EXECUTE PAYROLL
   └─▶ Go to Dashboard → Run Payroll
   └─▶ Review total amount and recipients
   └─▶ Click "Run Payroll"
   └─▶ Confirm in MetaMask
   └─▶ All team members receive their salaries instantly!

6. VIEW HISTORY
   └─▶ Go to Dashboard → History
   └─▶ See all past payroll executions
   └─▶ Click transaction hash to view on Etherscan
```

### 6.2 Team Member Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        TEAM MEMBER JOURNEY                                │
└──────────────────────────────────────────────────────────────────────────┘

1. GET ADDED BY OWNER
   └─▶ Owner adds your wallet address to the contract
   └─▶ Your salary is set on-chain

2. CONNECT TO APP
   └─▶ Visit the app
   └─▶ Connect with your registered wallet
   └─▶ App detects you're a member (not owner)
   └─▶ Shows member-only view

3. VIEW YOUR INFO
   └─▶ See your monthly salary
   └─▶ See when you were last paid
   └─▶ See when next payroll is expected

4. RECEIVE PAYMENT
   └─▶ Owner executes payroll
   └─▶ ETH appears in your wallet automatically
   └─▶ No action required from you!
```

---

## 7. Key Components Explained

### 7.1 Web3Context State

```typescript
interface Web3ContextType {
  // Connection
  isConnected: boolean; // Is wallet connected?
  isConnecting: boolean; // Connection in progress?
  address: string | null; // Connected wallet address
  chainId: number | null; // Which network (1=mainnet, 11155111=sepolia)

  // Contract
  contract: Contract | null; // ethers.js contract instance
  isOwner: boolean; // Is connected user the owner?
  contractBalance: bigint; // ETH in the contract (in wei)

  // Team data
  teamMembers: TeamMember[]; // Array of all team members

  // Payroll
  lastPayrollDate: bigint; // Timestamp of last execution
  nextPayrollDate: bigint; // When next payroll is allowed
  payrollHistory: PayrollEvent[]; // Past payroll events

  // Actions (functions to call)
  connectWallet: () => Promise<void>;
  addTeamMember: (wallet: string, salary: string) => Promise<void>;
  runPayroll: () => Promise<void>;
  // ... etc
}
```

### 7.2 The Button Component

```tsx
// src/components/ui/Button.tsx

// Variants change the appearance
const variants = {
  primary: 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg',
  secondary: 'bg-dark-800 text-dark-100 border border-dark-600',
  ghost: 'text-dark-300 hover:bg-dark-800/50',
  danger: 'bg-gradient-to-r from-accent-rose to-red-500 text-white',
};

// Usage:
<Button variant="primary" onClick={handleClick}>
  Click Me
</Button>

<Button variant="danger" isLoading={true}>
  Processing...
</Button>
```

### 7.3 The Card Component

```tsx
// src/components/ui/Card.tsx

// Glass morphism effect with blur
const baseStyles = `
  bg-dark-900/50        // Semi-transparent background
  backdrop-blur-sm      // Blur effect behind
  border border-dark-700/50  // Subtle border
  rounded-2xl           // Rounded corners
`;

// StatCard variant for displaying metrics
<StatCard
  title="Contract Balance"
  value="5.25 ETH"
  subtitle="Available for payroll"
  icon={<BanknotesIcon />}
/>;
```

### 7.4 Modal Component

```tsx
// Used for confirmations and forms
<Modal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  title="Add Team Member"
>
  <Input label="Wallet Address" value={wallet} onChange={...} />
  <Input label="Salary" value={salary} onChange={...} />
  <Button onClick={handleSubmit}>Add Member</Button>
</Modal>
```

---

## 8. Data Flow

### 8.1 Adding a Team Member

```
┌─────────────────────────────────────────────────────────────────────────┐
│ USER ACTION: Clicks "Add Member" button                                 │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND: Opens modal, user enters wallet + salary                      │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ VALIDATION: Check if wallet is valid Ethereum address                   │
│             Check if salary is positive number                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ WEB3 CONTEXT: Calls addTeamMember(wallet, salary)                       │
│               - Converts salary to wei                                   │
│               - Calls contract.addTeamMember()                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ METAMASK: Prompts user to sign transaction                              │
│           Shows gas fee estimate                                         │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ BLOCKCHAIN: Transaction is broadcast to network                         │
│             Miners/validators include it in a block                     │
│             Contract's addTeamMember() executes                         │
│             Event TeamMemberAdded is emitted                            │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND: tx.wait() resolves                                            │
│           Shows success toast                                            │
│           Calls refreshData() to fetch updated member list              │
│           UI updates to show new member                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Executing Payroll

```
CONTRACT STATE BEFORE:
┌─────────────────────────────────┐
│ Contract Balance: 10 ETH        │
│ Members:                        │
│   - Alice: 2 ETH/month         │
│   - Bob: 3 ETH/month           │
│   - Carol: 1.5 ETH/month       │
│ Last Payroll: Jan 1, 2026      │
└─────────────────────────────────┘
                │
                ▼
        executePayroll()
                │
                ▼
┌─────────────────────────────────┐
│ CHECKS:                         │
│ ✓ Caller is owner              │
│ ✓ 30 days have passed          │
│ ✓ Balance (10) >= Total (6.5)  │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│ TRANSFERS:                      │
│ → Send 2 ETH to Alice          │
│ → Send 3 ETH to Bob            │
│ → Send 1.5 ETH to Carol        │
└─────────────────────────────────┘
                │
                ▼
CONTRACT STATE AFTER:
┌─────────────────────────────────┐
│ Contract Balance: 3.5 ETH       │
│ Members:                        │
│   - Alice: lastPaid = now      │
│   - Bob: lastPaid = now        │
│   - Carol: lastPaid = now      │
│ Last Payroll: Jan 29, 2026     │
└─────────────────────────────────┘
```

---

## 9. Security Considerations

### 9.1 Smart Contract Security

| Threat                  | Protection                                                         |
| ----------------------- | ------------------------------------------------------------------ |
| **Reentrancy Attack**   | `nonReentrant` modifier from OpenZeppelin prevents recursive calls |
| **Unauthorized Access** | `onlyOwner` modifier restricts sensitive functions                 |
| **Double Payment**      | Time-lock requires 30 days between payroll executions              |
| **Insufficient Funds**  | Balance check before executing any transfers                       |
| **Integer Overflow**    | Solidity 0.8+ has built-in overflow protection                     |

### 9.2 Frontend Security

| Consideration                | Implementation                                       |
| ---------------------------- | ---------------------------------------------------- |
| **Input Validation**         | All user inputs validated before sending to contract |
| **Address Validation**       | Uses `ethers.isAddress()` to verify wallet addresses |
| **Amount Validation**        | Checks for valid numbers before `parseEther()`       |
| **Transaction Confirmation** | Modal requires user confirmation before execution    |

### 9.3 Best Practices

```solidity
// Always check return values
(bool success, ) = payable(recipient).call{value: amount}("");
require(success, "Transfer failed");

// Use specific error messages
require(_wallet != address(0), "Invalid wallet address");
require(_salary > 0, "Salary must be greater than 0");

// Emit events for transparency
emit TeamMemberAdded(_wallet, _salary);
```

---

## 10. Deployment Guide

### 10.1 Deploy Smart Contract

**Option A: Using Remix (Easiest)**

1. Go to [remix.ethereum.org](https://remix.ethereum.org)
2. Create new file `PayrollContract.sol`
3. Paste the contract code
4. In "Solidity Compiler" tab, compile with version 0.8.19+
5. In "Deploy & Run" tab:
   - Environment: "Injected Provider - MetaMask"
   - Select Sepolia testnet in MetaMask
   - Click "Deploy"
6. Copy the deployed contract address

**Option B: Using Hardhat**

```bash
# Install Hardhat
npm install --save-dev hardhat

# Create hardhat.config.js
npx hardhat init

# Deploy script (scripts/deploy.js)
async function main() {
  const PayrollContract = await ethers.getContractFactory("PayrollContract");
  const contract = await PayrollContract.deploy();
  await contract.waitForDeployment();
  console.log("Deployed to:", await contract.getAddress());
}

# Run deployment
npx hardhat run scripts/deploy.js --network sepolia
```

### 10.2 Update Frontend

After deploying, update `src/lib/contract.ts`:

```typescript
// Replace with your actual deployed address
export const PAYROLL_CONTRACT_ADDRESS = "0x1234...YourAddress...5678";
```

### 10.3 Get Test ETH

For Sepolia testnet:

- [Sepolia Faucet](https://sepoliafaucet.com/)
- [Alchemy Faucet](https://sepoliafaucet.com/)

### 10.4 Deploy Frontend

```bash
# Build for production
npm run build

# Deploy to Vercel
vercel deploy

# Or deploy to any static hosting
# (Netlify, GitHub Pages, etc.)
```

---

## Summary

PayFlow works through a combination of:

1. **Smart Contract** - Holds funds and executes payments on the blockchain
2. **Web3 Context** - Manages wallet connection and contract interactions
3. **React Frontend** - Provides user interface for all operations
4. **ethers.js** - Bridges frontend to blockchain via MetaMask

The owner deploys the contract, adds team members, funds it, and executes payroll. Team members simply connect to view their salary info and automatically receive payments when payroll runs.

Everything is transparent, trustless, and automated! 🚀

---

_Last updated: January 2026_
