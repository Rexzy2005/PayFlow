'use client';

import { motion } from 'framer-motion';
import {
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  TicketIcon,
  UsersIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { Card, Button } from '@/components/ui';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { formatEth, formatAddress } from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';
import Link from 'next/link';

export default function HistoryPage() {
  const { isLoading, currentProject, chainId } = useWeb3();

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Payroll History</h1>
          <p className="text-dark-400">Loading project data...</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  // No project selected
  if (!currentProject) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Payroll History</h1>
          <p className="text-dark-400">View all past payroll executions</p>
        </div>
        <Card className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <ExclamationTriangleIcon className="w-8 h-8 text-accent-amber" />
          </div>
          <h3 className="text-white font-semibold mb-2">No Project Selected</h3>
          <p className="text-dark-400 text-sm mb-6">
            Please select a project to view its payroll history.
          </p>
          <Link href="/dashboard">
            <Button variant="primary">Go to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const hasHistory = currentProject.stats.totalPayrollRecords > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Payroll History</h1>
        <p className="text-dark-400">
          Payment summary for <span className="text-primary-400">{currentProject.name}</span>
        </p>
      </div>

      {/* ERC-1155 Info Banner */}
      <Card className="bg-primary-500/5 border-primary-500/20">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center flex-shrink-0">
            <TicketIcon className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold mb-1">ERC-1155 Payment Proofs</h3>
            <p className="text-dark-400 text-sm">
              Each payment generates an on-chain ERC-1155 token as a soulbound proof. 
              These tokens cannot be transferred and serve as permanent payment receipts.
            </p>
          </div>
        </div>
      </Card>

      {/* Summary Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <Card className="text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent-cyan/10 flex items-center justify-center">
              <TicketIcon className="w-6 h-6 text-accent-cyan" />
            </div>
            <div className="text-dark-400 text-sm mb-1">Total Payment Records</div>
            <div className="text-3xl font-bold text-white">
              {currentProject.stats.totalPayrollRecords}
            </div>
            <div className="text-dark-500 text-xs mt-1">ERC-1155 tokens minted</div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent-emerald/10 flex items-center justify-center">
              <BanknotesIcon className="w-6 h-6 text-accent-emerald" />
            </div>
            <div className="text-dark-400 text-sm mb-1">Total Distributed</div>
            <div className="text-3xl font-bold text-white">
              {formatEth(currentProject.stats.totalPaidOut)} {currency}
            </div>
            <div className="text-dark-500 text-xs mt-1">All-time payouts</div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-primary-500/10 flex items-center justify-center">
              <UsersIcon className="w-6 h-6 text-primary-400" />
            </div>
            <div className="text-dark-400 text-sm mb-1">Active Recipients</div>
            <div className="text-3xl font-bold text-white">
              {currentProject.stats.activeMembers}
            </div>
            <div className="text-dark-500 text-xs mt-1">Team members</div>
          </Card>
        </motion.div>
      </div>

      {/* Team Member Payment History */}
      {!hasHistory ? (
        <Card className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <ClockIcon className="w-8 h-8 text-dark-500" />
          </div>
          <h3 className="text-white font-semibold mb-2">No Payroll History</h3>
          <p className="text-dark-400 text-sm mb-6">
            Payment records will appear here after payroll execution.
          </p>
          {currentProject.isManager && (
            <Link href="/dashboard/payroll">
              <Button variant="primary">Run First Payroll</Button>
            </Link>
          )}
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <h3 className="text-lg font-semibold text-white mb-4">Team Member Earnings</h3>
            <div className="space-y-3">
              {currentProject.teamMembers.map((member, index) => (
                <div
                  key={member.wallet}
                  className="flex items-center justify-between p-4 bg-dark-800/30 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center text-primary-400 font-medium">
                      {index + 1}
                    </div>
                    <div>
                      <div className="text-white font-mono text-sm">
                        {formatAddress(member.wallet, 6)}
                      </div>
                      <div className="text-dark-500 text-xs">
                        {member.paymentsCount.toString()} payments received
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-white font-semibold">
                      {formatEth(member.totalEarned)} {currency}
                    </div>
                    <div className="text-dark-500 text-xs">Total earned</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {/* How Payment Proofs Work */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <h3 className="text-lg font-semibold text-white mb-4">How Payment Proofs Work</h3>
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                <span className="text-primary-400 font-bold text-lg">1</span>
              </div>
              <div className="text-white font-medium mb-1">Payroll Executed</div>
              <div className="text-dark-400 text-sm">
                Manager signs and executes payroll, transferring funds to team
              </div>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                <span className="text-primary-400 font-bold text-lg">2</span>
              </div>
              <div className="text-white font-medium mb-1">Token Minted</div>
              <div className="text-dark-400 text-sm">
                ERC-1155 soulbound token minted for each recipient as proof
              </div>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-3">
                <span className="text-primary-400 font-bold text-lg">3</span>
              </div>
              <div className="text-white font-medium mb-1">Permanent Record</div>
              <div className="text-dark-400 text-sm">
                Token contains payment details and cannot be transferred
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
