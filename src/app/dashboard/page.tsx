'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import {
  BanknotesIcon,
  UsersIcon,
  CalendarDaysIcon,
  ArrowTrendingUpIcon,
  ClockIcon,
  CheckCircleIcon,
  FolderIcon,
  PlusIcon,
  WalletIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { StatCard, Card, Button, Modal, Input } from '@/components/ui';
import { CardSkeleton } from '@/components/ui/Skeleton';
import {
  formatEth,
  formatDate,
  getRelativeTime,
} from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';
import Link from 'next/link';
import { ethers } from 'ethers';

export default function DashboardOverview() {
  const {
    isLoading,
    walletBalance,
    currentProject,
    managedProjects,
    memberProjects,
    totalProjectsCount,
    totalMonthlyIncome,
    totalEarned,
    chainId,
    address,
    selectProject,
    createProject,
    isCreatingProject,
  } = useWeb3();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    await createProject(newProjectName, [], []);
    setShowCreateModal(false);
    setNewProjectName('');
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-dark-400">Loading your payroll data...</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  const allProjects = [...managedProjects, ...memberProjects];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-dark-400">Overview of your payroll across all projects</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Wallet & Aggregated Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <StatCard
            title="Wallet Balance"
            value={`${formatEth(walletBalance)} ${currency}`}
            subtitle="Your connected wallet"
            icon={<WalletIcon className="w-6 h-6" />}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <StatCard
            title="Total Projects"
            value={totalProjectsCount.toString()}
            subtitle={`${managedProjects.length} managed, ${memberProjects.length} member`}
            icon={<FolderIcon className="w-6 h-6" />}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <StatCard
            title="Monthly Income"
            value={`${formatEth(totalMonthlyIncome)} ${currency}`}
            subtitle="From all projects"
            icon={<ArrowTrendingUpIcon className="w-6 h-6" />}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <StatCard
            title="Total Earned"
            value={`${formatEth(totalEarned)} ${currency}`}
            subtitle="All-time earnings"
            icon={<BanknotesIcon className="w-6 h-6" />}
          />
        </motion.div>
      </div>

      {/* Projects List & Quick Actions */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Projects You Manage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Projects You Manage</h2>
              <span className="text-dark-400 text-sm">{managedProjects.length} projects</span>
            </div>

            {managedProjects.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-dark-800 flex items-center justify-center">
                  <FolderIcon className="w-6 h-6 text-dark-500" />
                </div>
                <p className="text-dark-400 text-sm mb-4">No projects yet</p>
                <Button variant="secondary" size="sm" onClick={() => setShowCreateModal(true)}>
                  Create Your First Project
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {managedProjects.slice(0, 4).map((project) => (
                  <button
                    key={project.projectId.toString()}
                    onClick={() => selectProject(project.projectId)}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors ${
                      currentProject?.projectId === project.projectId
                        ? 'bg-primary-500/10 border border-primary-500/30'
                        : 'bg-dark-800/30 hover:bg-dark-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-cyan/20 flex items-center justify-center">
                        <span className="text-primary-400 font-bold">
                          {project.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="text-left">
                        <div className="text-white font-medium">{project.name}</div>
                        <div className="text-dark-400 text-xs">
                          {project.stats.activeMembers} members · {formatEth(project.totalPayroll)} {currency}/mo
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-accent-emerald text-sm">Manager</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        {/* Projects You're Part Of */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Projects You're Part Of</h2>
              <span className="text-dark-400 text-sm">{memberProjects.length} projects</span>
            </div>

            {memberProjects.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-dark-800 flex items-center justify-center">
                  <UsersIcon className="w-6 h-6 text-dark-500" />
                </div>
                <p className="text-dark-400 text-sm">
                  You haven't been added to any projects yet
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {memberProjects.slice(0, 4).map((project) => {
                  const userMember = project.teamMembers.find(
                    m => m.wallet.toLowerCase() === address?.toLowerCase()
                  );
                  return (
                    <button
                      key={project.projectId.toString()}
                      onClick={() => selectProject(project.projectId)}
                      className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors ${
                        currentProject?.projectId === project.projectId
                          ? 'bg-primary-500/10 border border-primary-500/30'
                          : 'bg-dark-800/30 hover:bg-dark-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent-cyan/20 to-accent-emerald/20 flex items-center justify-center">
                          <span className="text-accent-cyan font-bold">
                            {project.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="text-left">
                          <div className="text-white font-medium">{project.name}</div>
                          <div className="text-dark-400 text-xs">
                            Your salary: {formatEth(userMember?.salary || BigInt(0))} {currency}/mo
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-accent-cyan text-sm">Member</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Current Project Details */}
      {currentProject && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Current Project: {currentProject.name}
                </h2>
                <p className="text-dark-400 text-sm">
                  {currentProject.isManager ? 'You are a manager' : 'You are a member'}
                </p>
              </div>
              {currentProject.isManager && (
                <div className="flex gap-2">
                  <Link href="/dashboard/team">
                    <Button variant="secondary" size="sm">
                      <UsersIcon className="w-4 h-4 mr-2" />
                      Manage Team
                    </Button>
                  </Link>
                  <Link href="/dashboard/payroll">
                    <Button size="sm">
                      <BanknotesIcon className="w-4 h-4 mr-2" />
                      Run Payroll
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-4 gap-4">
              <div className="p-4 bg-dark-800/30 rounded-lg">
                <div className="text-dark-400 text-sm mb-1">Team Members</div>
                <div className="text-white text-xl font-bold">{currentProject.stats.activeMembers}</div>
              </div>
              <div className="p-4 bg-dark-800/30 rounded-lg">
                <div className="text-dark-400 text-sm mb-1">Monthly Payroll</div>
                <div className="text-white text-xl font-bold">{formatEth(currentProject.totalPayroll)} {currency}</div>
              </div>
              <div className="p-4 bg-dark-800/30 rounded-lg">
                <div className="text-dark-400 text-sm mb-1">Payroll Runs</div>
                <div className="text-white text-xl font-bold">{currentProject.stats.totalPayrollRecords}</div>
              </div>
              <div className="p-4 bg-dark-800/30 rounded-lg">
                <div className="text-dark-400 text-sm mb-1">Total Paid Out</div>
                <div className="text-white text-xl font-bold">{formatEth(currentProject.stats.totalPaidOut)} {currency}</div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {/* Non-Custodial Info Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <Card className="bg-gradient-to-r from-primary-500/10 to-accent-cyan/10 border-primary-500/20">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center flex-shrink-0">
              <CheckCircleIcon className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold mb-1">Non-Custodial Payroll</h3>
              <p className="text-dark-300 text-sm">
                PayFlow v2.0 uses a non-custodial model. Your funds stay in your wallet until you execute payroll.
                Managers sign payroll intents, then funds transfer directly from your wallet to team members.
                ERC-1155 tokens are minted as on-chain payment proofs.
              </p>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Create Project Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Project"
      >
        <div className="space-y-4">
          <Input
            label="Project Name"
            placeholder="e.g., My DAO, DevTeam Q1"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
          />
          <p className="text-dark-400 text-sm">
            You can add team members after creating the project.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateProject} 
              isLoading={isCreatingProject}
              disabled={!newProjectName.trim()}
            >
              Create Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
