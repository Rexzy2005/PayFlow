import { ethers } from 'ethers';

// Format ETH amount with proper decimals
export const formatEth = (wei: bigint, decimals: number = 4): string => {
  const ethValue = ethers.formatEther(wei);
  const num = parseFloat(ethValue);
  
  if (num === 0) return '0';
  if (num < 0.0001) return '< 0.0001';
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
};

// Format address for display (0x1234...5678)
export const formatAddress = (address: string, chars: number = 4): string => {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

// Format timestamp to readable date
export const formatDate = (timestamp: bigint | number): string => {
  const ts = typeof timestamp === 'bigint' ? Number(timestamp) : timestamp;
  if (ts === 0) return 'Never';
  
  const date = new Date(ts * 1000);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Format timestamp to readable date and time
export const formatDateTime = (timestamp: bigint | number): string => {
  const ts = typeof timestamp === 'bigint' ? Number(timestamp) : timestamp;
  if (ts === 0) return 'Never';
  
  const date = new Date(ts * 1000);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Calculate time until next payroll
export const getTimeUntil = (timestamp: bigint | number): string => {
  const ts = typeof timestamp === 'bigint' ? Number(timestamp) : timestamp;
  if (ts === 0) return 'Not scheduled';
  
  const now = Math.floor(Date.now() / 1000);
  const diff = ts - now;
  
  if (diff <= 0) return 'Ready now';
  
  const days = Math.floor(diff / (24 * 60 * 60));
  const hours = Math.floor((diff % (24 * 60 * 60)) / (60 * 60));
  const minutes = Math.floor((diff % (60 * 60)) / 60);
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

// Validate Ethereum address
export const isValidAddress = (address: string): boolean => {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
};

// Validate ETH amount
export const isValidEthAmount = (amount: string): boolean => {
  try {
    const num = parseFloat(amount);
    if (isNaN(num) || num < 0) return false;
    ethers.parseEther(amount);
    return true;
  } catch {
    return false;
  }
};

// Get relative time (e.g., "2 hours ago")
export const getRelativeTime = (timestamp: bigint | number): string => {
  const ts = typeof timestamp === 'bigint' ? Number(timestamp) : timestamp;
  if (ts === 0) return 'Never';
  
  const now = Math.floor(Date.now() / 1000);
  const diff = now - ts;
  
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
  if (diff < 2592000) return `${Math.floor(diff / 604800)} weeks ago`;
  
  return formatDate(ts);
};

// Calculate total monthly payroll
export const calculateTotalMonthlyPayroll = (
  members: Array<{ salary: bigint; isActive: boolean }>
): bigint => {
  return members.reduce((total, member) => {
    if (member.isActive) {
      return total + member.salary;
    }
    return total;
  }, BigInt(0));
};

// Generate a gradient color based on address
export const addressToGradient = (address: string): string => {
  if (!address) return 'from-gray-500 to-gray-600';
  
  const colors = [
    'from-purple-500 to-pink-500',
    'from-blue-500 to-cyan-500',
    'from-green-500 to-emerald-500',
    'from-orange-500 to-amber-500',
    'from-rose-500 to-red-500',
    'from-indigo-500 to-violet-500',
    'from-teal-500 to-cyan-500',
    'from-fuchsia-500 to-purple-500',
  ];
  
  const index = parseInt(address.slice(2, 4), 16) % colors.length;
  return colors[index];
};

// Copy to clipboard
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

// Format large numbers with abbreviations
export const formatLargeNumber = (num: number): string => {
  if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
  return num.toFixed(2);
};
