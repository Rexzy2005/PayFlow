# PayFlow - Web3 Payroll Platform

<div align="center">

![PayFlow Banner](https://via.placeholder.com/800x200/4c1d95/ffffff?text=PayFlow+%7C+Web3+Payroll)

**Automated, Trustless Payroll for Web3 Teams and DAOs**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.19-363636?style=for-the-badge&logo=solidity)](https://soliditylang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

</div>

---

## 🌟 Overview

PayFlow is a decentralized payroll management platform that enables DAOs and Web3 teams to manage salary payments securely and transparently on the blockchain. Built with modern Web3 technologies, it provides a seamless experience for both administrators and team members.

### Key Features

- 🔒 **Trust-Minimized Payouts** - Smart contract holds and distributes funds
- 👁️ **On-Chain Transparency** - Full audit trail on the blockchain
- ⚡ **One-Click Payroll** - Pay your entire team with a single transaction
- 🛡️ **Secure Smart Contract** - Reentrancy protection & access controls
- 🏛️ **DAO-Ready** - Perfect for decentralized organizations

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- MetaMask or compatible Web3 wallet

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/payflow.git

# Navigate to project directory
cd payflow

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🏗️ Tech Stack

### Frontend

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **ethers.js** - Ethereum interactions

### Smart Contract

- **Solidity 0.8.19** - Smart contract language
- **OpenZeppelin** - Security libraries
- **Hardhat** - Development environment (optional)

---

## 📁 Project Structure

```
payflow/
├── contracts/
│   └── PayrollContract.sol    # Main smart contract
├── src/
│   ├── app/                   # Next.js App Router pages
│   │   ├── page.tsx           # Landing page
│   │   └── dashboard/         # Dashboard pages
│   ├── components/
│   │   ├── landing/           # Landing page components
│   │   ├── dashboard/         # Dashboard components
│   │   └── ui/                # Reusable UI components
│   ├── context/
│   │   └── Web3Context.tsx    # Web3 state management
│   └── lib/
│       ├── contract.ts        # Contract ABI & address
│       └── utils.ts           # Utility functions
├── public/                    # Static assets
└── package.json
```

---

## 🔧 Configuration

### Contract Address

Update the contract address in `src/lib/contract.ts`:

```typescript
export const PAYROLL_CONTRACT_ADDRESS = "0x...your_deployed_contract...";
```

### Supported Networks

The app supports multiple networks out of the box:

- Ethereum Mainnet
- Sepolia Testnet
- Goerli Testnet
- Polygon
- Local Hardhat

---

## 📋 Smart Contract

### Deployment

1. Install Hardhat (if not already):

```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
```

2. Deploy to testnet:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Key Functions

| Function                           | Description             | Access |
| ---------------------------------- | ----------------------- | ------ |
| `addTeamMember(address, salary)`   | Add a new team member   | Owner  |
| `updateSalary(address, newSalary)` | Update member salary    | Owner  |
| `removeTeamMember(address)`        | Remove a team member    | Owner  |
| `executePayroll()`                 | Execute salary payments | Owner  |
| `withdraw(amount)`                 | Withdraw funds          | Owner  |

### Security Features

- ✅ Reentrancy Guard
- ✅ Owner-only functions
- ✅ Time-locked payouts
- ✅ Balance checks before execution

---

## 🎨 UI/UX Features

- **Dark Mode First** - Modern Web3 aesthetic
- **Responsive Design** - Works on all devices
- **Smooth Animations** - Framer Motion powered
- **Loading States** - Skeleton loaders for blockchain calls
- **Toast Notifications** - Clear feedback for all actions
- **Wallet Integration** - Seamless MetaMask connection

---

## 📖 Usage Guide

### For Contract Owners

1. **Connect Wallet** - Use MetaMask to connect
2. **Add Team Members** - Input wallet addresses and salaries
3. **Deposit Funds** - Add ETH to the contract
4. **Execute Payroll** - One click to pay everyone

### For Team Members

1. **Connect Wallet** - Connect with your registered address
2. **View Dashboard** - See your salary and payment status
3. **Track Payments** - Monitor payment history

---

## 🧪 Testing

```bash
# Run frontend tests
npm test

# Run smart contract tests
npx hardhat test
```

---

## 🚢 Deployment

### Frontend (Vercel)

```bash
npm run build
vercel deploy
```

### Smart Contract (Sepolia)

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [OpenZeppelin](https://openzeppelin.com/) for secure contract libraries
- [Next.js](https://nextjs.org/) for the amazing framework
- [Tailwind CSS](https://tailwindcss.com/) for utility-first CSS
- [Framer Motion](https://www.framer.com/motion/) for animations
- [ethers.js](https://ethers.org/) for Ethereum interactions

---

<div align="center">

**Built with ❤️ for the Web3 community**

[Website](https://payflow.example.com) • [Documentation](https://docs.payflow.example.com) • [Twitter](https://twitter.com/payflow)

</div>
