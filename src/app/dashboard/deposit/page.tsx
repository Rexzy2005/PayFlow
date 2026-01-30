'use client';

import { motion } from 'framer-motion';
import {
  BanknotesIcon,
  WalletIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { Button, Card } from '@/components/ui';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { formatEth } from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';
import Link from 'next/link';

export default function WalletPage() {
  const {
    isLoading,
    walletBalance,
    currentProject,
    chainId,
    refreshData,
  } = useWeb3();

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  const totalPayroll = currentProject?.totalPayroll || BigInt(0);
  const hasEnoughForPayroll = walletBalance >= totalPayroll;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Your Wallet</h1>
          <p className="text-dark-400">Loading...</p>
        </div>
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Your Wallet</h1>
          <p className="text-dark-400">
            Non-custodial fund management - funds stay in your wallet
          </p>
        </div>
        <Button variant="secondary" onClick={refreshData}>
          <ArrowPathIcon className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Wallet Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-gradient-to-br from-primary-500/5 to-accent-cyan/5 border-primary-500/20">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <WalletIcon className="w-7 h-7 text-primary-400" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Wallet Balance</div>
                <div className="text-3xl font-bold text-white">
                  {formatEth(walletBalance)} {currency}
                </div>
              </div>
            </div>

            {currentProject && (
              <div className="space-y-3 pt-4 border-t border-dark-700/50">
                <div className="flex justify-between text-sm">
                  <span className="text-dark-400">Monthly Payroll ({currentProject.name})</span>
                  <span className="text-white font-medium">{formatEth(totalPayroll)} {currency}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-dark-400">After Payroll</span>
                  <span className={`font-medium ${hasEnoughForPayroll ? 'text-accent-emerald' : 'text-accent-rose'}`}>
                    {formatEth(walletBalance > totalPayroll ? walletBalance - totalPayroll : BigInt(0))} {currency}
                  </span>
                </div>
                {hasEnoughForPayroll ? (
                  <div className="flex items-center gap-2 text-accent-emerald text-sm">
                    <CheckCircleIcon className="w-4 h-4" />
                    Sufficient funds for payroll
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-accent-rose text-sm">
                    <ShieldCheckIcon className="w-4 h-4" />
                    Need {formatEth(totalPayroll - walletBalance)} more {currency}
                  </div>
                )}
              </div>
            )}
          </Card>
        </motion.div>

        {/* Non-Custodial Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-accent-emerald/10 flex items-center justify-center">
                <ShieldCheckIcon className="w-5 h-5 text-accent-emerald" />
              </div>
              <h2 className="text-lg font-semibold text-white">Non-Custodial Model</h2>
            </div>

            <div className="space-y-4 text-dark-400 text-sm">
              <p>
                PayFlow v2.0 uses a <span className="text-white font-medium">non-custodial</span> model. 
                This means your funds remain in your connected wallet at all times until you execute payroll.
              </p>
              <p>
                When you run payroll, you'll sign a transaction that transfers funds directly from 
                your wallet to team members. The smart contract never holds your funds.
              </p>
              <div className="pt-4 border-t border-dark-700">
                <div className="text-white font-medium mb-2">Benefits:</div>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-emerald" />
                    Full control over your funds
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-emerald" />
                    No smart contract risk for deposits
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-emerald" />
                    Transparent direct transfers
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-emerald" />
                    ERC-1155 payment proofs on-chain
                  </li>
                </ul>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* How it Works */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2"
        >
          <Card>
            <h3 className="text-lg font-semibold text-white mb-6">How Payroll Execution Works</h3>
            <div className="grid sm:grid-cols-4 gap-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                  <span className="text-primary-400 font-bold text-lg">1</span>
                </div>
                <div className="text-white font-medium mb-1">Sign Intent</div>
                <div className="text-dark-400 text-sm">
                  Manager signs an EIP-712 typed message authorizing payroll
                </div>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                  <span className="text-primary-400 font-bold text-lg">2</span>
                </div>
                <div className="text-white font-medium mb-1">Transfer Funds</div>
                <div className="text-dark-400 text-sm">
                  Funds transfer directly from your wallet to team members
                </div>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                  <span className="text-primary-400 font-bold text-lg">3</span>
                </div>
                <div className="text-white font-medium mb-1">Record On-Chain</div>
                <div className="text-dark-400 text-sm">
                  Payment details recorded in the smart contract
                </div>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                  <span className="text-primary-400 font-bold text-lg">4</span>
                </div>
                <div className="text-white font-medium mb-1">Mint Proofs</div>
                <div className="text-dark-400 text-sm">
                  ERC-1155 soulbound tokens minted as payment receipts
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2"
        >
          <Card>
            <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Link href="/dashboard/payroll" className="block">
                <div className="p-4 bg-primary-500/10 border border-primary-500/20 rounded-xl hover:bg-primary-500/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                      <BanknotesIcon className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <div className="text-white font-medium">Run Payroll</div>
                      <div className="text-dark-400 text-sm">Execute payments to team</div>
                    </div>
                  </div>
                </div>
              </Link>

              <Link href="/dashboard/history" className="block">
                <div className="p-4 bg-dark-800/50 border border-dark-700/50 rounded-xl hover:bg-dark-800 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-dark-700/50 flex items-center justify-center">
                      <CheckCircleIcon className="w-5 h-5 text-dark-300" />
                    </div>
                    <div>
                      <div className="text-white font-medium">View History</div>
                      <div className="text-dark-400 text-sm">See payment records</div>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
