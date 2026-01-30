// ============================================================
// PayFlow v2.0 - Multi-Project Non-Custodial Contract Configuration
// ============================================================

// ============ Contract Addresses ============
// Replace these with your deployed contract addresses
export const FACTORY_CONTRACT_ADDRESS = '0x0000000000000000000000000000000000000000';

// Legacy export for backwards compatibility
export const PAYROLL_CONTRACT_ADDRESS = FACTORY_CONTRACT_ADDRESS;

// ============ EIP-712 Domain ============
export const EIP712_DOMAIN = {
  name: 'PayFlow',
  version: '2.0',
};

// ============ Role Constants ============
export const ROLES = {
  MANAGER_ROLE: '0x241ecf16d79d0f8dbfb92cbc07fe17840425976cf0667f022fe9877caa831b08',
  MEMBER_ROLE: '0x829b824e2329e205435d941c9f13baf578548505571a7e36436e4fe75f0b8e01',
  DEFAULT_ADMIN_ROLE: '0x0000000000000000000000000000000000000000000000000000000000000000',
};

// ============ PayrollFactory ABI ============
export const FACTORY_ABI = [
  {
    inputs: [
      { internalType: 'string', name: '_name', type: 'string' },
      { internalType: 'address[]', name: '_initialMembers', type: 'address[]' },
      { internalType: 'uint256[]', name: '_initialSalaries', type: 'uint256[]' },
    ],
    name: 'createPayroll',
    outputs: [
      { internalType: 'uint256', name: 'projectId', type: 'uint256' },
      { internalType: 'address', name: 'payrollAddress', type: 'address' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '_manager', type: 'address' }],
    name: 'getProjectsForManager',
    outputs: [{ internalType: 'uint256[]', name: '', type: 'uint256[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '_member', type: 'address' }],
    name: 'getProjectsForMember',
    outputs: [{ internalType: 'uint256[]', name: '', type: 'uint256[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: '_projectId', type: 'uint256' }],
    name: 'getPayrollContract',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256[]', name: '_projectIds', type: 'uint256[]' }],
    name: 'getProjectsInfo',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'projectId', type: 'uint256' },
          { internalType: 'string', name: 'name', type: 'string' },
          { internalType: 'address', name: 'payrollContract', type: 'address' },
          { internalType: 'address', name: 'creator', type: 'address' },
          { internalType: 'uint256', name: 'createdAt', type: 'uint256' },
          { internalType: 'bool', name: 'isActive', type: 'bool' },
        ],
        internalType: 'struct PayrollFactory.ProjectInfo[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'projectIdCounter',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'projectId', type: 'uint256' },
      { indexed: true, internalType: 'address', name: 'payrollContract', type: 'address' },
      { indexed: true, internalType: 'address', name: 'creator', type: 'address' },
      { indexed: false, internalType: 'string', name: 'name', type: 'string' },
    ],
    name: 'PayrollCreated',
    type: 'event',
  },
];

// ============ Payroll Contract ABI ============
export const PAYROLL_ABI = [
  {
    inputs: [],
    name: 'projectId',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'projectName',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_wallet', type: 'address' },
      { internalType: 'uint256', name: '_salary', type: 'uint256' },
    ],
    name: 'addMember',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_wallet', type: 'address' },
      { internalType: 'uint256', name: '_newSalary', type: 'uint256' },
    ],
    name: 'updateMemberSalary',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '_wallet', type: 'address' }],
    name: 'removeMember',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address[]', name: '_recipients', type: 'address[]' },
      { internalType: 'uint256[]', name: '_amounts', type: 'uint256[]' },
      { internalType: 'uint256', name: '_deadline', type: 'uint256' },
      { internalType: 'bytes', name: '_signature', type: 'bytes' },
    ],
    name: 'recordPayroll',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_recipient', type: 'address' },
      { internalType: 'uint256', name: '_amount', type: 'uint256' },
      { internalType: 'uint256', name: '_deadline', type: 'uint256' },
      { internalType: 'bytes', name: '_signature', type: 'bytes' },
    ],
    name: 'recordSinglePayment',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getTeamMembers',
    outputs: [
      {
        components: [
          { internalType: 'address', name: 'wallet', type: 'address' },
          { internalType: 'uint256', name: 'salary', type: 'uint256' },
          { internalType: 'uint256', name: 'totalEarned', type: 'uint256' },
          { internalType: 'uint256', name: 'lastPaidAt', type: 'uint256' },
          { internalType: 'uint256', name: 'paymentsCount', type: 'uint256' },
          { internalType: 'bool', name: 'isActive', type: 'bool' },
        ],
        internalType: 'struct Payroll.TeamMember[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getTotalPayrollAmount',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getProjectStats',
    outputs: [
      { internalType: 'uint256', name: 'totalMembers', type: 'uint256' },
      { internalType: 'uint256', name: 'activeMembers', type: 'uint256' },
      { internalType: 'uint256', name: 'totalPayrollRecords', type: 'uint256' },
      { internalType: 'uint256', name: 'totalPaidOut', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
    name: 'getNonce',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'bytes32', name: 'role', type: 'bytes32' },
      { internalType: 'address', name: 'account', type: 'address' },
    ],
    name: 'hasRole',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'MANAGER_ROLE',
    outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: '_offset', type: 'uint256' },
      { internalType: 'uint256', name: '_limit', type: 'uint256' },
    ],
    name: 'getPayrollRecords',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'recordId', type: 'uint256' },
          { internalType: 'uint256', name: 'timestamp', type: 'uint256' },
          { internalType: 'uint256', name: 'totalAmount', type: 'uint256' },
          { internalType: 'uint256', name: 'recipientCount', type: 'uint256' },
          { internalType: 'address', name: 'executor', type: 'address' },
          { internalType: 'address', name: 'signer', type: 'address' },
          { internalType: 'bytes32', name: 'proofHash', type: 'bytes32' },
        ],
        internalType: 'struct Payroll.PayrollRecord[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'recordId', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'totalAmount', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'recipientCount', type: 'uint256' },
      { indexed: true, internalType: 'address', name: 'executor', type: 'address' },
      { indexed: true, internalType: 'address', name: 'signer', type: 'address' },
    ],
    name: 'PayrollRecorded',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'member', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'salary', type: 'uint256' },
    ],
    name: 'MemberAdded',
    type: 'event',
  },
];

// Legacy ABI export for backwards compatibility
export const PAYROLL_CONTRACT_ABI = PAYROLL_ABI;

// ============ EIP-712 Types for Signing ============
export const EIP712_TYPES = {
  PayrollExecution: [
    { name: 'projectId', type: 'uint256' },
    { name: 'recipients', type: 'address[]' },
    { name: 'amounts', type: 'uint256[]' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
  SinglePayment: [
    { name: 'projectId', type: 'uint256' },
    { name: 'recipient', type: 'address' },
    { name: 'amount', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
};

// ============ Helper Types ============
export interface ProjectInfo {
  projectId: bigint;
  name: string;
  payrollContract: string;
  creator: string;
  createdAt: bigint;
  isActive: boolean;
}

export interface TeamMember {
  wallet: string;
  salary: bigint;
  totalEarned: bigint;
  lastPaidAt: bigint;
  paymentsCount: bigint;
  isActive: boolean;
}

// ============ Network Configurations ============
export const SUPPORTED_NETWORKS: Record<number, { name: string; currency: string; explorer: string }> = {
  1: {
    name: 'Ethereum Mainnet',
    currency: 'ETH',
    explorer: 'https://etherscan.io',
  },
  11155111: {
    name: 'Sepolia Testnet',
    currency: 'ETH',
    explorer: 'https://sepolia.etherscan.io',
  },
  137: {
    name: 'Polygon Mainnet',
    currency: 'MATIC',
    explorer: 'https://polygonscan.com',
  },
  80002: {
    name: 'Polygon Amoy',
    currency: 'MATIC',
    explorer: 'https://amoy.polygonscan.com',
  },
  42161: {
    name: 'Arbitrum One',
    currency: 'ETH',
    explorer: 'https://arbiscan.io',
  },
  8453: {
    name: 'Base',
    currency: 'ETH',
    explorer: 'https://basescan.org',
  },
  31337: {
    name: 'Hardhat Local',
    currency: 'ETH',
    explorer: '',
  },
};

// Helper function to get network info
export const getNetworkInfo = (chainId: number) => {
  return SUPPORTED_NETWORKS[chainId] || {
    name: 'Unknown Network',
    currency: 'ETH',
    explorer: '',
  };
};

// ============ Constants ============
export const DEFAULT_DEADLINE_MINUTES = 30;
