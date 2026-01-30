'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { ethers, BrowserProvider, JsonRpcSigner, Contract } from 'ethers';
import toast from 'react-hot-toast';
import { 
  FACTORY_CONTRACT_ADDRESS, 
  FACTORY_ABI, 
  PAYROLL_ABI, 
  EIP712_DOMAIN,
  EIP712_TYPES,
  ROLES,
  ProjectInfo,
  TeamMember,
  DEFAULT_DEADLINE_MINUTES
} from '@/lib/contract';

// ============ Types ============
interface PayrollRecord {
  recordId: bigint;
  timestamp: bigint;
  totalAmount: bigint;
  recipientCount: bigint;
  executor: string;
  signer: string;
  proofHash: string;
}

interface ProjectWithDetails extends ProjectInfo {
  teamMembers: TeamMember[];
  totalPayroll: bigint;
  isManager: boolean;
  isMember: boolean;
  stats: {
    totalMembers: number;
    activeMembers: number;
    totalPayrollRecords: number;
    totalPaidOut: bigint;
  };
}

interface Web3ContextType {
  // Connection state
  isConnected: boolean;
  isConnecting: boolean;
  address: string | null;
  chainId: number | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  walletBalance: bigint;
  
  // Factory contract
  factoryContract: Contract | null;
  
  // Multi-project state
  managedProjects: ProjectWithDetails[];
  memberProjects: ProjectWithDetails[];
  currentProject: ProjectWithDetails | null;
  
  // Aggregated stats
  totalProjectsCount: number;
  totalMonthlyIncome: bigint;
  totalEarned: bigint;
  
  // Actions
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  
  // Project management
  createProject: (name: string, members: string[], salaries: string[]) => Promise<void>;
  selectProject: (projectId: bigint) => Promise<void>;
  
  // Member management (for current project)
  addMember: (wallet: string, salary: string) => Promise<void>;
  updateMemberSalary: (wallet: string, newSalary: string) => Promise<void>;
  removeMember: (wallet: string) => Promise<void>;
  
  // Non-custodial payroll (sign + transfer + record)
  signAndExecutePayroll: () => Promise<void>;
  signPayrollIntent: () => Promise<{ signature: string; deadline: bigint; nonce: bigint } | null>;
  executeDirectTransfers: (recipients: string[], amounts: bigint[]) => Promise<string[]>;
  recordPayrollOnChain: (
    recipients: string[],
    amounts: bigint[],
    deadline: bigint,
    signature: string
  ) => Promise<void>;
  
  // Single payment support
  signAndExecuteSinglePayment: (recipientWallet: string, amount: bigint) => Promise<void>;
  signSinglePaymentIntent: (recipient: string, amount: bigint) => Promise<{ signature: string; deadline: bigint; nonce: bigint } | null>;
  recordSinglePaymentOnChain: (
    recipient: string,
    amount: bigint,
    deadline: bigint,
    signature: string
  ) => Promise<void>;
  
  // Data refresh
  refreshData: () => Promise<void>;
  refreshCurrentProject: () => Promise<void>;
  
  // Loading states
  isLoading: boolean;
  isCreatingProject: boolean;
  isExecutingPayroll: boolean;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export function Web3Provider({ children }: { children: ReactNode }) {
  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [walletBalance, setWalletBalance] = useState<bigint>(BigInt(0));
  
  // Factory contract
  const [factoryContract, setFactoryContract] = useState<Contract | null>(null);
  
  // Multi-project state
  const [managedProjects, setManagedProjects] = useState<ProjectWithDetails[]>([]);
  const [memberProjects, setMemberProjects] = useState<ProjectWithDetails[]>([]);
  const [currentProject, setCurrentProject] = useState<ProjectWithDetails | null>(null);
  
  // Aggregated stats
  const [totalProjectsCount, setTotalProjectsCount] = useState(0);
  const [totalMonthlyIncome, setTotalMonthlyIncome] = useState<bigint>(BigInt(0));
  const [totalEarned, setTotalEarned] = useState<bigint>(BigInt(0));
  
  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isExecutingPayroll, setIsExecutingPayroll] = useState(false);

  // Check if wallet is already connected
  useEffect(() => {
    const checkConnection = async () => {
      if (typeof window !== 'undefined' && window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            await connectWallet();
          }
        } catch (error) {
          console.error('Error checking wallet connection:', error);
        }
      }
    };
    checkConnection();
  }, []);

  // Listen for account/chain changes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.ethereum) {
      const handleAccountsChanged = async (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          setAddress(accounts[0]);
          await refreshData();
        }
      };

      const handleChainChanged = () => {
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
      
      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, []);

  // ============ Connection Functions ============
  const connectWallet = async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      toast.error('Please install MetaMask to connect your wallet');
      return;
    }

    setIsConnecting(true);
    try {
      const browserProvider = new BrowserProvider(window.ethereum);
      const accounts = await browserProvider.send('eth_requestAccounts', []);
      const network = await browserProvider.getNetwork();
      const walletSigner = await browserProvider.getSigner();
      const balance = await browserProvider.getBalance(accounts[0]);
      
      setProvider(browserProvider);
      setSigner(walletSigner);
      setAddress(accounts[0]);
      setChainId(Number(network.chainId));
      setWalletBalance(balance);
      setIsConnected(true);

      // Initialize factory contract
      const factory = new Contract(
        FACTORY_CONTRACT_ADDRESS,
        FACTORY_ABI,
        walletSigner
      );
      setFactoryContract(factory);

      toast.success('Wallet connected successfully!');
      
      // Fetch user's projects
      await fetchUserProjects(factory, accounts[0], browserProvider, walletSigner);
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      toast.error(error.message || 'Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setIsConnected(false);
    setAddress(null);
    setChainId(null);
    setProvider(null);
    setSigner(null);
    setFactoryContract(null);
    setWalletBalance(BigInt(0));
    setManagedProjects([]);
    setMemberProjects([]);
    setCurrentProject(null);
    toast.success('Wallet disconnected');
  };

  // ============ Data Fetching ============
  const fetchUserProjects = async (
    factory: Contract,
    userAddress: string,
    providerInstance: BrowserProvider,
    signerInstance: JsonRpcSigner
  ) => {
    setIsLoading(true);
    try {
      // Update wallet balance
      const balance = await providerInstance.getBalance(userAddress);
      setWalletBalance(balance);

      // Get project IDs where user is manager
      let managerProjectIds: bigint[] = [];
      try {
        managerProjectIds = await factory.getProjectsForManager(userAddress);
      } catch (e) {
        console.log('No managed projects or contract not deployed');
      }

      // Get project IDs where user is member
      let memberProjectIds: bigint[] = [];
      try {
        memberProjectIds = await factory.getProjectsForMember(userAddress);
      } catch (e) {
        console.log('No member projects');
      }

      // Fetch details for managed projects
      const managedDetails = await fetchProjectsDetails(
        factory, 
        managerProjectIds, 
        userAddress,
        signerInstance,
        true
      );
      setManagedProjects(managedDetails);

      // Fetch details for member projects (exclude duplicates)
      const uniqueMemberIds = memberProjectIds.filter(
        id => !managerProjectIds.some(mid => mid === id)
      );
      const memberDetails = await fetchProjectsDetails(
        factory, 
        uniqueMemberIds, 
        userAddress,
        signerInstance,
        false
      );
      setMemberProjects(memberDetails);

      // Calculate aggregated stats
      const allProjects = [...managedDetails, ...memberDetails];
      setTotalProjectsCount(allProjects.length);
      
      // Calculate total monthly income (sum of salaries where user is member)
      let monthlyIncome = BigInt(0);
      let totalEarnedSum = BigInt(0);
      
      for (const project of allProjects) {
        const userMember = project.teamMembers.find(
          m => m.wallet.toLowerCase() === userAddress.toLowerCase()
        );
        if (userMember) {
          monthlyIncome += userMember.salary;
          totalEarnedSum += userMember.totalEarned;
        }
      }
      
      setTotalMonthlyIncome(monthlyIncome);
      setTotalEarned(totalEarnedSum);

      // Auto-select first managed project if available
      if (managedDetails.length > 0 && !currentProject) {
        setCurrentProject(managedDetails[0]);
      } else if (memberDetails.length > 0 && !currentProject) {
        setCurrentProject(memberDetails[0]);
      }
    } catch (error) {
      console.error('Error fetching user projects:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProjectsDetails = async (
    factory: Contract,
    projectIds: bigint[],
    userAddress: string,
    signerInstance: JsonRpcSigner,
    isManager: boolean
  ): Promise<ProjectWithDetails[]> => {
    const projects: ProjectWithDetails[] = [];
    
    for (const projectId of projectIds) {
      try {
        // Get basic project info
        const info = await factory.projectInfo(projectId);
        
        // Create payroll contract instance
        const payrollContract = new Contract(
          info.payrollContract,
          PAYROLL_ABI,
          signerInstance
        );

        // Fetch team members
        let teamMembers: TeamMember[] = [];
        try {
          teamMembers = await payrollContract.getTeamMembers();
        } catch (e) {
          console.log('Could not fetch team members');
        }

        // Fetch stats
        let stats = {
          totalMembers: 0,
          activeMembers: 0,
          totalPayrollRecords: 0,
          totalPaidOut: BigInt(0),
        };
        try {
          const contractStats = await payrollContract.getProjectStats();
          stats = {
            totalMembers: Number(contractStats.totalMembers),
            activeMembers: Number(contractStats.activeMembers),
            totalPayrollRecords: Number(contractStats.totalPayrollRecords),
            totalPaidOut: contractStats.totalPaidOut,
          };
        } catch (e) {
          console.log('Could not fetch stats');
        }

        // Calculate total payroll amount
        let totalPayroll = BigInt(0);
        try {
          totalPayroll = await payrollContract.getTotalPayrollAmount();
        } catch (e) {
          // Calculate from team members
          totalPayroll = teamMembers.reduce(
            (sum, m) => m.isActive ? sum + m.salary : sum, 
            BigInt(0)
          );
        }

        // Check if user is member in this project
        const isMember = teamMembers.some(
          m => m.wallet.toLowerCase() === userAddress.toLowerCase() && m.isActive
        );

        projects.push({
          projectId: info.projectId,
          name: info.name,
          payrollContract: info.payrollContract,
          creator: info.creator,
          createdAt: info.createdAt,
          isActive: info.isActive,
          teamMembers,
          totalPayroll,
          isManager,
          isMember,
          stats,
        });
      } catch (error) {
        console.error(`Error fetching project ${projectId}:`, error);
      }
    }
    
    return projects;
  };

  const refreshData = useCallback(async () => {
    if (factoryContract && address && provider && signer) {
      await fetchUserProjects(factoryContract, address, provider, signer);
    }
  }, [factoryContract, address, provider, signer]);

  const refreshCurrentProject = useCallback(async () => {
    if (!currentProject || !signer || !address) return;
    
    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );

      const teamMembers = await payrollContract.getTeamMembers();
      const totalPayroll = await payrollContract.getTotalPayrollAmount();
      const stats = await payrollContract.getProjectStats();

      setCurrentProject({
        ...currentProject,
        teamMembers,
        totalPayroll,
        stats: {
          totalMembers: Number(stats.totalMembers),
          activeMembers: Number(stats.activeMembers),
          totalPayrollRecords: Number(stats.totalPayrollRecords),
          totalPaidOut: stats.totalPaidOut,
        },
      });
    } catch (error) {
      console.error('Error refreshing current project:', error);
    }
  }, [currentProject, signer, address]);

  // ============ Project Management ============
  const createProject = async (name: string, members: string[], salaries: string[]) => {
    if (!factoryContract || !signer) {
      toast.error('Please connect your wallet first');
      return;
    }

    setIsCreatingProject(true);
    try {
      const salariesWei = salaries.map(s => ethers.parseEther(s));
      
      const tx = await factoryContract.createPayroll(name, members, salariesWei);
      toast.loading('Creating project...', { id: 'createProject' });
      const receipt = await tx.wait();
      
      // Get the new project ID from events
      const event = receipt.logs.find((log: any) => {
        try {
          const parsed = factoryContract.interface.parseLog(log);
          return parsed?.name === 'PayrollCreated';
        } catch {
          return false;
        }
      });

      toast.success('Project created successfully!', { id: 'createProject' });
      await refreshData();
    } catch (error: any) {
      console.error('Error creating project:', error);
      toast.error(error.reason || 'Failed to create project', { id: 'createProject' });
    } finally {
      setIsCreatingProject(false);
    }
  };

  const selectProject = async (projectId: bigint) => {
    const project = [...managedProjects, ...memberProjects].find(
      p => p.projectId === projectId
    );
    if (project) {
      setCurrentProject(project);
    }
  };

  // ============ Member Management ============
  const addMember = async (wallet: string, salary: string) => {
    if (!currentProject || !currentProject.isManager || !signer) {
      toast.error('Only managers can add members');
      return;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );
      
      const salaryWei = ethers.parseEther(salary);
      const tx = await payrollContract.addMember(wallet, salaryWei);
      toast.loading('Adding member...', { id: 'addMember' });
      await tx.wait();
      toast.success('Member added successfully!', { id: 'addMember' });
      await refreshCurrentProject();
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.reason || 'Failed to add member', { id: 'addMember' });
    }
  };

  const updateMemberSalary = async (wallet: string, newSalary: string) => {
    if (!currentProject || !currentProject.isManager || !signer) {
      toast.error('Only managers can update salaries');
      return;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );
      
      const salaryWei = ethers.parseEther(newSalary);
      const tx = await payrollContract.updateMemberSalary(wallet, salaryWei);
      toast.loading('Updating salary...', { id: 'updateSalary' });
      await tx.wait();
      toast.success('Salary updated successfully!', { id: 'updateSalary' });
      await refreshCurrentProject();
    } catch (error: any) {
      console.error('Error updating salary:', error);
      toast.error(error.reason || 'Failed to update salary', { id: 'updateSalary' });
    }
  };

  const removeMember = async (wallet: string) => {
    if (!currentProject || !currentProject.isManager || !signer) {
      toast.error('Only managers can remove members');
      return;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );
      
      const tx = await payrollContract.removeMember(wallet);
      toast.loading('Removing member...', { id: 'removeMember' });
      await tx.wait();
      toast.success('Member removed successfully!', { id: 'removeMember' });
      await refreshCurrentProject();
    } catch (error: any) {
      console.error('Error removing member:', error);
      toast.error(error.reason || 'Failed to remove member', { id: 'removeMember' });
    }
  };

  // ============ Non-Custodial Payroll ============
  const signPayrollIntent = async (): Promise<{ signature: string; deadline: bigint; nonce: bigint } | null> => {
    if (!currentProject || !signer || !address) {
      toast.error('No project selected or wallet not connected');
      return null;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );

      // Get active members
      const activeMembers = currentProject.teamMembers.filter(m => m.isActive);
      if (activeMembers.length === 0) {
        toast.error('No active members to pay');
        return null;
      }

      const recipients = activeMembers.map(m => m.wallet);
      const amounts = activeMembers.map(m => m.salary);
      
      // Get nonce for signer
      const nonce = await payrollContract.getNonce(address);
      
      // Set deadline (30 minutes from now)
      const deadline = BigInt(Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_MINUTES * 60);

      // Create EIP-712 typed data
      const domain = {
        name: EIP712_DOMAIN.name,
        version: EIP712_DOMAIN.version,
        chainId: chainId,
        verifyingContract: currentProject.payrollContract,
      };

      const message = {
        projectId: currentProject.projectId,
        recipients,
        amounts,
        nonce,
        deadline,
      };

      // Sign the typed data
      const signature = await signer.signTypedData(
        domain,
        { PayrollExecution: EIP712_TYPES.PayrollExecution },
        message
      );

      return { signature, deadline, nonce };
    } catch (error: any) {
      console.error('Error signing payroll intent:', error);
      toast.error('Failed to sign payroll intent');
      return null;
    }
  };

  const executeDirectTransfers = async (
    recipients: string[],
    amounts: bigint[]
  ): Promise<string[]> => {
    if (!signer) {
      toast.error('Wallet not connected');
      return [];
    }

    const txHashes: string[] = [];
    
    for (let i = 0; i < recipients.length; i++) {
      try {
        const tx = await signer.sendTransaction({
          to: recipients[i],
          value: amounts[i],
        });
        txHashes.push(tx.hash);
        toast.success(`Paid ${ethers.formatEther(amounts[i])} ETH to ${recipients[i].slice(0, 6)}...`);
        await tx.wait();
      } catch (error: any) {
        console.error(`Error transferring to ${recipients[i]}:`, error);
        toast.error(`Failed to pay ${recipients[i].slice(0, 6)}...`);
      }
    }
    
    return txHashes;
  };

  const recordPayrollOnChain = async (
    recipients: string[],
    amounts: bigint[],
    deadline: bigint,
    signature: string
  ) => {
    if (!currentProject || !signer) {
      toast.error('No project selected');
      return;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );

      const tx = await payrollContract.recordPayroll(
        recipients,
        amounts,
        deadline,
        signature
      );
      
      toast.loading('Recording payroll on-chain...', { id: 'recordPayroll' });
      await tx.wait();
      toast.success('Payroll recorded! NFT proofs minted.', { id: 'recordPayroll' });
      await refreshCurrentProject();
    } catch (error: any) {
      console.error('Error recording payroll:', error);
      toast.error(error.reason || 'Failed to record payroll', { id: 'recordPayroll' });
    }
  };

  const signAndExecutePayroll = async () => {
    if (!currentProject || !currentProject.isManager) {
      toast.error('Only managers can execute payroll');
      return;
    }

    setIsExecutingPayroll(true);
    try {
      // Step 1: Get active members
      const activeMembers = currentProject.teamMembers.filter(m => m.isActive);
      if (activeMembers.length === 0) {
        toast.error('No active members to pay');
        return;
      }

      const recipients = activeMembers.map(m => m.wallet);
      const amounts = activeMembers.map(m => m.salary);
      const totalAmount = amounts.reduce((sum, a) => sum + a, BigInt(0));

      // Check wallet balance
      if (walletBalance < totalAmount) {
        toast.error(`Insufficient balance. Need ${ethers.formatEther(totalAmount)} ETH`);
        return;
      }

      // Step 2: Sign payroll intent
      toast.loading('Signing payroll intent...', { id: 'payroll' });
      const signResult = await signPayrollIntent();
      if (!signResult) {
        toast.error('Failed to sign payroll', { id: 'payroll' });
        return;
      }

      // Step 3: Execute direct transfers
      toast.loading('Executing transfers...', { id: 'payroll' });
      const txHashes = await executeDirectTransfers(recipients, amounts);
      
      if (txHashes.length !== recipients.length) {
        toast.error('Some transfers failed', { id: 'payroll' });
        return;
      }

      // Step 4: Record on-chain and mint proofs
      toast.loading('Recording on-chain & minting proofs...', { id: 'payroll' });
      await recordPayrollOnChain(
        recipients,
        amounts,
        signResult.deadline,
        signResult.signature
      );

      toast.success('Payroll completed successfully!', { id: 'payroll' });
      
      // Refresh wallet balance
      if (provider && address) {
        const newBalance = await provider.getBalance(address);
        setWalletBalance(newBalance);
      }
    } catch (error: any) {
      console.error('Error executing payroll:', error);
      toast.error(error.message || 'Payroll execution failed', { id: 'payroll' });
    } finally {
      setIsExecutingPayroll(false);
    }
  };

  // ============ Single Payment Functions ============
  const signSinglePaymentIntent = async (
    recipient: string,
    amount: bigint
  ): Promise<{ signature: string; deadline: bigint; nonce: bigint } | null> => {
    if (!currentProject || !signer || !address) {
      toast.error('No project selected or wallet not connected');
      return null;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );

      // Get nonce for signer
      const nonce = await payrollContract.getNonce(address);
      
      // Set deadline (30 minutes from now)
      const deadline = BigInt(Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_MINUTES * 60);

      // Create EIP-712 typed data for single payment
      const domain = {
        name: EIP712_DOMAIN.name,
        version: EIP712_DOMAIN.version,
        chainId: chainId,
        verifyingContract: currentProject.payrollContract,
      };

      const message = {
        projectId: currentProject.projectId,
        recipient,
        amount,
        nonce,
        deadline,
      };

      // Sign the typed data
      const signature = await signer.signTypedData(
        domain,
        { SinglePayment: EIP712_TYPES.SinglePayment },
        message
      );

      return { signature, deadline, nonce };
    } catch (error: any) {
      console.error('Error signing single payment intent:', error);
      toast.error('Failed to sign payment intent');
      return null;
    }
  };

  const recordSinglePaymentOnChain = async (
    recipient: string,
    amount: bigint,
    deadline: bigint,
    signature: string
  ) => {
    if (!currentProject || !signer) {
      toast.error('No project selected');
      return;
    }

    try {
      const payrollContract = new Contract(
        currentProject.payrollContract,
        PAYROLL_ABI,
        signer
      );

      const tx = await payrollContract.recordSinglePayment(
        recipient,
        amount,
        deadline,
        signature
      );
      
      toast.loading('Recording payment on-chain...', { id: 'recordSinglePayment' });
      await tx.wait();
      toast.success('Payment recorded! NFT proof minted.', { id: 'recordSinglePayment' });
      await refreshCurrentProject();
    } catch (error: any) {
      console.error('Error recording single payment:', error);
      toast.error(error.reason || 'Failed to record payment', { id: 'recordSinglePayment' });
    }
  };

  const signAndExecuteSinglePayment = async (recipientWallet: string, amount: bigint) => {
    if (!currentProject || !currentProject.isManager) {
      toast.error('Only managers can execute payments');
      return;
    }

    setIsExecutingPayroll(true);
    try {
      // Check wallet balance
      if (walletBalance < amount) {
        toast.error(`Insufficient balance. Need ${ethers.formatEther(amount)} ETH`);
        return;
      }

      // Step 1: Sign payment intent
      toast.loading('Signing payment intent...', { id: 'singlePayment' });
      const signResult = await signSinglePaymentIntent(recipientWallet, amount);
      if (!signResult) {
        toast.error('Failed to sign payment', { id: 'singlePayment' });
        return;
      }

      // Step 2: Execute direct transfer
      toast.loading('Executing transfer...', { id: 'singlePayment' });
      const txHashes = await executeDirectTransfers([recipientWallet], [amount]);
      
      if (txHashes.length !== 1) {
        toast.error('Transfer failed', { id: 'singlePayment' });
        return;
      }

      // Step 3: Record on-chain and mint proof
      toast.loading('Recording on-chain & minting proof...', { id: 'singlePayment' });
      await recordSinglePaymentOnChain(
        recipientWallet,
        amount,
        signResult.deadline,
        signResult.signature
      );

      toast.success('Payment completed successfully!', { id: 'singlePayment' });
      
      // Refresh wallet balance
      if (provider && address) {
        const newBalance = await provider.getBalance(address);
        setWalletBalance(newBalance);
      }
    } catch (error: any) {
      console.error('Error executing single payment:', error);
      toast.error(error.message || 'Payment execution failed', { id: 'singlePayment' });
    } finally {
      setIsExecutingPayroll(false);
    }
  };

  // ============ Context Value ============
  const value: Web3ContextType = {
    isConnected,
    isConnecting,
    address,
    chainId,
    provider,
    signer,
    walletBalance,
    factoryContract,
    managedProjects,
    memberProjects,
    currentProject,
    totalProjectsCount,
    totalMonthlyIncome,
    totalEarned,
    connectWallet,
    disconnectWallet,
    createProject,
    selectProject,
    addMember,
    updateMemberSalary,
    removeMember,
    signAndExecutePayroll,
    signPayrollIntent,
    executeDirectTransfers,
    recordPayrollOnChain,
    signAndExecuteSinglePayment,
    signSinglePaymentIntent,
    recordSinglePaymentOnChain,
    refreshData,
    refreshCurrentProject,
    isLoading,
    isCreatingProject,
    isExecutingPayroll,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (context === undefined) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
}

// Type declaration for window.ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}
