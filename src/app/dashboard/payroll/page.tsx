'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BanknotesIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  UsersIcon,
  WalletIcon,
  DocumentCheckIcon,
  ShieldCheckIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { Button, Card, Modal } from '@/components/ui';
import { CardSkeleton } from '@/components/ui/Skeleton';
import {
  formatEth,
  formatDate,
  formatAddress,
} from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';
import Link from 'next/link';

type PayrollMode = 'bulk' | 'single';

export default function PayrollPage() {
  const {
    isLoading,
    walletBalance,
    currentProject,
    signAndExecutePayroll,
    signAndExecuteSinglePayment,
    isExecutingPayroll,
    chainId,
    address,
  } = useWeb3();

  const [payrollMode, setPayrollMode] = useState<PayrollMode>('bulk');
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  const teamMembers = currentProject?.teamMembers || [];
  const activeMembers = teamMembers.filter((m) => m.isActive);
  const totalPayroll = currentProject?.totalPayroll || BigInt(0);
  
  const selectedMemberData = selectedMember 
    ? activeMembers.find(m => m.wallet === selectedMember) 
    : null;
  
  const paymentAmount = payrollMode === 'bulk' 
    ? totalPayroll 
    : (selectedMemberData?.salary || BigInt(0));
  
  const hasEnoughBalance = walletBalance >= paymentAmount;
  const canExecuteBulkPayroll = activeMembers.length > 0 && walletBalance >= totalPayroll && currentProject?.isManager;
  const canExecuteSinglePayment = selectedMember && selectedMemberData && walletBalance >= selectedMemberData.salary && currentProject?.isManager;

  const handleRunPayroll = async () => {
    if (payrollMode === 'bulk') {
      await signAndExecutePayroll();
    } else if (selectedMember && selectedMemberData) {
      await signAndExecuteSinglePayment(selectedMember, selectedMemberData.salary);
    }
    setIsConfirmModalOpen(false);
    setSelectedMember(null);
  };

  const openSinglePaymentModal = (wallet: string) => {
    setSelectedMember(wallet);
    setPayrollMode('single');
    setIsConfirmModalOpen(true);
  };

  const openBulkPaymentModal = () => {
    setPayrollMode('bulk');
    setSelectedMember(null);
    setIsConfirmModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Run Payroll</h1>
          <p className="text-dark-400">Loading payroll data...</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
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
          <h1 className="text-2xl font-bold text-white mb-2">Run Payroll</h1>
          <p className="text-dark-400">Execute salary payments for team members</p>
        </div>
        <Card className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <ExclamationTriangleIcon className="w-8 h-8 text-accent-amber" />
          </div>
          <h3 className="text-white font-semibold mb-2">No Project Selected</h3>
          <p className="text-dark-400 text-sm mb-6">
            Please select or create a project first to run payroll.
          </p>
          <Link href="/dashboard">
            <Button variant="primary">Go to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  // Not a manager
  if (!currentProject.isManager) {
    const userMember = teamMembers.find(m => m.wallet.toLowerCase() === address?.toLowerCase());
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Your Payroll Info</h1>
          <p className="text-dark-400">
            View your salary in <span className="text-primary-400">{currentProject.name}</span>
          </p>
        </div>

        <Card className="bg-accent-cyan/5 border-accent-cyan/20">
          <div className="flex items-center gap-3">
            <ShieldCheckIcon className="w-6 h-6 text-accent-cyan" />
            <div className="text-dark-300 text-sm">
              You are a member of this project. Only managers can execute payroll.
            </div>
          </div>
        </Card>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <BanknotesIcon className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Your Salary</div>
                <div className="text-xl font-bold text-white">
                  {formatEth(userMember?.salary || BigInt(0))} {currency}
                </div>
                <div className="text-dark-500 text-xs mt-1">Monthly</div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-emerald/10 flex items-center justify-center">
                <CheckCircleIcon className="w-6 h-6 text-accent-emerald" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Status</div>
                <div className="text-xl font-bold text-white">
                  {userMember?.isActive ? 'Active' : 'Inactive'}
                </div>
                <div className="text-dark-500 text-xs mt-1">In this project</div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-cyan/10 flex items-center justify-center">
                <DocumentCheckIcon className="w-6 h-6 text-accent-cyan" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Payments Received</div>
                <div className="text-xl font-bold text-white">
                  {userMember?.paymentsCount?.toString() || '0'}
                </div>
                <div className="text-dark-500 text-xs mt-1">On-chain records</div>
              </div>
            </div>
          </Card>
        </div>

        <Card>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center flex-shrink-0">
              <BanknotesIcon className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold mb-1">How Non-Custodial Payroll Works</h3>
              <p className="text-dark-400 text-sm">
                When payroll is executed, the manager signs a transaction and funds transfer 
                directly from their wallet to yours. An ERC-1155 token is minted as proof 
                of payment - this is a soulbound receipt stored on-chain.
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Manager view
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Run Payroll</h1>
        <p className="text-dark-400">
          Execute payments for <span className="text-primary-400">{currentProject.name}</span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <BanknotesIcon className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Total Amount</div>
                <div className="text-xl font-bold text-white">
                  {formatEth(totalPayroll)} {currency}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-cyan/10 flex items-center justify-center">
                <UsersIcon className="w-6 h-6 text-accent-cyan" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Recipients</div>
                <div className="text-xl font-bold text-white">
                  {activeMembers.length} member{activeMembers.length !== 1 ? 's' : ''}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-emerald/10 flex items-center justify-center">
                <WalletIcon className="w-6 h-6 text-accent-emerald" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Your Balance</div>
                <div className="text-xl font-bold text-white">
                  {formatEth(walletBalance)} {currency}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-amber/10 flex items-center justify-center">
                <DocumentCheckIcon className="w-6 h-6 text-accent-amber" />
              </div>
              <div>
                <div className="text-dark-400 text-sm">Payroll Records</div>
                <div className="text-xl font-bold text-white">
                  {currentProject.stats.totalPayrollRecords}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Main Payroll Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="bg-gradient-to-br from-primary-500/5 to-accent-cyan/5 border-primary-500/20">
          <div className="text-center py-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-primary-500/10 flex items-center justify-center">
              <BanknotesIcon className="w-10 h-10 text-primary-400" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">
              Execute Non-Custodial Payroll
            </h2>
            <p className="text-dark-400 mb-8 max-w-md mx-auto">
              Pay all {activeMembers.length} team member{activeMembers.length !== 1 ? 's' : ''} at once ({formatEth(totalPayroll)} {currency}), 
              or select individual members below for single payments.
            </p>

            {/* Non-Custodial Info */}
            <div className="max-w-md mx-auto mb-6">
              <div className="flex items-center gap-3 p-4 bg-primary-500/10 border border-primary-500/20 rounded-xl text-left">
                <CheckCircleIcon className="w-6 h-6 text-primary-400 flex-shrink-0" />
                <div>
                  <div className="text-primary-400 font-medium">Non-Custodial Transfer</div>
                  <div className="text-dark-400 text-sm">
                    Funds stay in your wallet until you execute. No contract holds your funds.
                  </div>
                </div>
              </div>
            </div>

            {/* Warnings */}
            <div className="space-y-3 max-w-md mx-auto mb-8">
              {walletBalance < totalPayroll && (
                <div className="flex items-center gap-3 p-4 bg-accent-rose/10 border border-accent-rose/20 rounded-xl text-left">
                  <ExclamationTriangleIcon className="w-6 h-6 text-accent-rose flex-shrink-0" />
                  <div>
                    <div className="text-accent-rose font-medium">Insufficient Balance for Bulk</div>
                    <div className="text-dark-400 text-sm">
                      Need {formatEth(totalPayroll - walletBalance)} more {currency} for full payroll. You can still pay individuals.
                    </div>
                  </div>
                </div>
              )}

              {activeMembers.length === 0 && (
                <div className="flex items-center gap-3 p-4 bg-accent-amber/10 border border-accent-amber/20 rounded-xl text-left">
                  <UsersIcon className="w-6 h-6 text-accent-amber flex-shrink-0" />
                  <div>
                    <div className="text-accent-amber font-medium">No Active Members</div>
                    <div className="text-dark-400 text-sm">
                      Add team members before running payroll.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Button
              variant="primary"
              size="lg"
              onClick={openBulkPaymentModal}
              disabled={!canExecuteBulkPayroll}
              isLoading={isExecutingPayroll && payrollMode === 'bulk'}
              className="min-w-[200px]"
            >
              <UsersIcon className="w-5 h-5 mr-2" />
              {isExecutingPayroll && payrollMode === 'bulk' ? 'Processing...' : 'Pay All Members'}
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Recipients Preview with Single Payment Option */}
      {activeMembers.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Team Members</h3>
              <span className="text-dark-400 text-sm">Click to pay individually</span>
            </div>
            <div className="space-y-3">
              {activeMembers.map((member, index) => {
                const canPayThisMember = walletBalance >= member.salary;
                return (
                  <div
                    key={member.wallet}
                    className="flex items-center justify-between p-3 bg-dark-800/30 rounded-lg hover:bg-dark-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center text-primary-400 font-medium text-sm">
                        {index + 1}
                      </div>
                      <code className="text-dark-300 text-sm">
                        {formatAddress(member.wallet, 8)}
                      </code>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-white font-medium">
                        {formatEth(member.salary)} {currency}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openSinglePaymentModal(member.wallet)}
                        disabled={!canPayThisMember || isExecutingPayroll}
                        className="text-primary-400 hover:text-primary-300"
                      >
                        <UserIcon className="w-4 h-4 mr-1" />
                        Pay
                      </Button>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between pt-3 border-t border-dark-700">
                <div className="text-dark-400 font-medium">Total</div>
                <div className="text-white font-bold text-lg">
                  {formatEth(totalPayroll)} {currency}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => {
          setIsConfirmModalOpen(false);
          setSelectedMember(null);
        }}
        title={payrollMode === 'bulk' ? 'Confirm Bulk Payroll' : 'Confirm Single Payment'}
        size="md"
      >
        <div className="mt-4 space-y-4">
          <div className="bg-dark-800/50 rounded-xl p-4 space-y-3">
            <div className="flex justify-between">
              <span className="text-dark-400">Payment Type</span>
              <span className={`font-semibold ${payrollMode === 'bulk' ? 'text-accent-cyan' : 'text-primary-400'}`}>
                {payrollMode === 'bulk' ? 'Bulk Payment' : 'Single Payment'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Amount</span>
              <span className="text-white font-semibold">
                {formatEth(paymentAmount)} {currency}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Recipient{payrollMode === 'bulk' ? 's' : ''}</span>
              <span className="text-white">
                {payrollMode === 'bulk' 
                  ? `${activeMembers.length} member${activeMembers.length !== 1 ? 's' : ''}`
                  : formatAddress(selectedMember || '', 6)
                }
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Network</span>
              <span className="text-white">{networkInfo?.name || 'Unknown'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Model</span>
              <span className="text-accent-cyan">Non-Custodial</span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-accent-amber/10 border border-accent-amber/20 rounded-xl">
            <ExclamationTriangleIcon className="w-5 h-5 text-accent-amber flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="text-accent-amber font-medium mb-1">
                Please confirm this action
              </div>
              <div className="text-dark-400">
                {payrollMode === 'bulk' 
                  ? 'You will sign a message and transfer funds to all team members.'
                  : `You will sign a message and transfer ${formatEth(paymentAmount)} ${currency} to this member.`
                }
                {' '}An ERC-1155 payment proof will be minted on-chain.
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="ghost"
              onClick={() => {
                setIsConfirmModalOpen(false);
                setSelectedMember(null);
              }}
              disabled={isExecutingPayroll}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleRunPayroll}
              isLoading={isExecutingPayroll}
            >
              {payrollMode === 'bulk' ? (
                <>
                  <UsersIcon className="w-4 h-4 mr-2" />
                  Pay All
                </>
              ) : (
                <>
                  <UserIcon className="w-4 h-4 mr-2" />
                  Pay Member
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
