'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cog6ToothIcon,
  DocumentDuplicateIcon,
  ArrowTopRightOnSquareIcon,
  CheckIcon,
  ShieldCheckIcon,
  FolderIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { Card, Button, Input } from '@/components/ui';
import { formatAddress, copyToClipboard, formatEth } from '@/lib/utils';
import { FACTORY_CONTRACT_ADDRESS, getNetworkInfo } from '@/lib/contract';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function SettingsPage() {
  const { 
    address, 
    chainId, 
    currentProject, 
    walletBalance,
    managedProjects,
    memberProjects,
  } = useWeb3();
  const [copied, setCopied] = useState<string | null>(null);

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  const handleCopy = async (text: string, label: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopied(label);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
        <p className="text-dark-400">
          Manage your connection and project settings
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Connection Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <Cog6ToothIcon className="w-5 h-5 text-primary-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Connection Info</h2>
            </div>

            <div className="space-y-4">
              {/* Wallet Address */}
              <div className="flex items-center justify-between p-4 bg-dark-800/50 rounded-xl">
                <div>
                  <div className="text-dark-400 text-sm mb-1">Your Wallet</div>
                  <div className="text-white font-medium font-mono">
                    {formatAddress(address || '', 8)}
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(address || '', 'Wallet address')}
                  className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                >
                  {copied === 'Wallet address' ? (
                    <CheckIcon className="w-5 h-5 text-accent-emerald" />
                  ) : (
                    <DocumentDuplicateIcon className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* Wallet Balance */}
              <div className="flex items-center justify-between p-4 bg-dark-800/50 rounded-xl">
                <div>
                  <div className="text-dark-400 text-sm mb-1">Wallet Balance</div>
                  <div className="text-white font-semibold">
                    {formatEth(walletBalance)} {currency}
                  </div>
                </div>
                <div className="text-dark-500 text-sm">Non-custodial</div>
              </div>

              {/* Network */}
              <div className="flex items-center justify-between p-4 bg-dark-800/50 rounded-xl">
                <div>
                  <div className="text-dark-400 text-sm mb-1">Network</div>
                  <div className="text-white font-medium flex items-center gap-2">
                    <div className="w-2 h-2 bg-accent-emerald rounded-full animate-pulse" />
                    {networkInfo?.name || 'Unknown Network'}
                  </div>
                </div>
                <div className="text-dark-500 text-sm">Chain ID: {chainId}</div>
              </div>

              {/* Projects Summary */}
              <div className="flex items-center justify-between p-4 bg-dark-800/50 rounded-xl">
                <div>
                  <div className="text-dark-400 text-sm mb-1">Your Projects</div>
                  <div className="text-white font-medium">
                    {managedProjects.length + memberProjects.length} total
                  </div>
                </div>
                <div className="text-dark-500 text-sm">
                  {managedProjects.length} managed, {memberProjects.length} member
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Current Project Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-accent-cyan/10 flex items-center justify-center">
                <FolderIcon className="w-5 h-5 text-accent-cyan" />
              </div>
              <h2 className="text-lg font-semibold text-white">Current Project</h2>
            </div>

            {currentProject ? (
              <div className="space-y-4">
                {/* Project Name */}
                <div className="p-4 bg-dark-800/50 rounded-xl">
                  <div className="text-dark-400 text-sm mb-1">Project Name</div>
                  <div className="text-white font-semibold">{currentProject.name}</div>
                </div>

                {/* Project Contract */}
                <div className="p-4 bg-dark-800/50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-dark-400 text-sm">Contract Address</div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(currentProject.payrollContract, 'Contract address')}
                        className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                      >
                        {copied === 'Contract address' ? (
                          <CheckIcon className="w-4 h-4 text-accent-emerald" />
                        ) : (
                          <DocumentDuplicateIcon className="w-4 h-4" />
                        )}
                      </button>
                      {networkInfo?.explorer && (
                        <a
                          href={`${networkInfo.explorer}/address/${currentProject.payrollContract}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                        >
                          <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="text-white font-mono text-sm break-all">
                    {currentProject.payrollContract}
                  </div>
                </div>

                {/* Role */}
                <div className="flex items-center justify-between p-4 bg-dark-800/50 rounded-xl">
                  <div>
                    <div className="text-dark-400 text-sm mb-1">Your Role</div>
                    <div className="text-white font-medium">
                      {currentProject.isManager ? 'Project Manager' : 'Team Member'}
                    </div>
                  </div>
                  <div
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      currentProject.isManager
                        ? 'bg-primary-500/20 text-primary-400'
                        : 'bg-accent-cyan/20 text-accent-cyan'
                    }`}
                  >
                    {currentProject.isManager ? 'Manager' : 'Member'}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-dark-800/50 rounded-xl text-center">
                    <div className="text-dark-500 text-xs mb-1">Team Members</div>
                    <div className="text-white font-bold">{currentProject.stats.activeMembers}</div>
                  </div>
                  <div className="p-3 bg-dark-800/50 rounded-xl text-center">
                    <div className="text-dark-500 text-xs mb-1">Total Paid</div>
                    <div className="text-white font-bold">{formatEth(currentProject.stats.totalPaidOut)} {currency}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-dark-800 flex items-center justify-center">
                  <ExclamationTriangleIcon className="w-6 h-6 text-accent-amber" />
                </div>
                <p className="text-dark-400 text-sm mb-4">No project selected</p>
                <Link href="/dashboard">
                  <Button variant="secondary" size="sm">Select a Project</Button>
                </Link>
              </div>
            )}
          </Card>
        </motion.div>

        {/* Factory Contract Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">
              Factory Contract
            </h2>

            <div className="space-y-4">
              {/* Factory Address */}
              <div className="p-4 bg-dark-800/50 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-dark-400 text-sm">Factory Address</div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(FACTORY_CONTRACT_ADDRESS, 'Factory address')}
                      className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                    >
                      {copied === 'Factory address' ? (
                        <CheckIcon className="w-4 h-4 text-accent-emerald" />
                      ) : (
                        <DocumentDuplicateIcon className="w-4 h-4" />
                      )}
                    </button>
                    {networkInfo?.explorer && (
                      <a
                        href={`${networkInfo.explorer}/address/${FACTORY_CONTRACT_ADDRESS}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                      >
                        <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="text-white font-mono text-sm break-all">
                  {FACTORY_CONTRACT_ADDRESS}
                </div>
              </div>

              {/* Non-Custodial Badge */}
              <div className="flex items-center gap-3 p-4 bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl">
                <ShieldCheckIcon className="w-6 h-6 text-accent-emerald" />
                <div>
                  <div className="text-accent-emerald font-medium text-sm">Non-Custodial Model</div>
                  <div className="text-dark-400 text-xs">
                    Funds stay in your wallet until payroll execution
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* About */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">
              About PayFlow v2.0
            </h2>

            <div className="space-y-4">
              <p className="text-dark-400 text-sm">
                PayFlow v2.0 is a non-custodial, multi-project payroll management system. 
                It uses the Factory Pattern to create isolated payroll contracts per project, 
                with Role-Based Access Control (RBAC) and ERC-1155 payment proofs.
              </p>

              <div className="pt-4 border-t border-dark-700">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-dark-500">Version</div>
                    <div className="text-white">2.0.0</div>
                  </div>
                  <div>
                    <div className="text-dark-500">License</div>
                    <div className="text-white">MIT</div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-dark-700">
                <div className="text-dark-500 text-sm mb-2">Key Features</div>
                <ul className="space-y-1 text-dark-400 text-sm">
                  <li>• Non-custodial fund management</li>
                  <li>• Factory pattern for isolated projects</li>
                  <li>• EIP-712 signed payroll intents</li>
                  <li>• ERC-1155 soulbound payment proofs</li>
                  <li>• OpenZeppelin AccessControl RBAC</li>
                </ul>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
