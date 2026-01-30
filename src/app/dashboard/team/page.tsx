'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  UserPlusIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { Button, Card, Input, Modal, Badge } from '@/components/ui';
import { TeamMemberSkeleton } from '@/components/ui/Skeleton';
import {
  formatAddress,
  formatEth,
  formatDate,
  isValidAddress,
  isValidEthAmount,
  addressToGradient,
  copyToClipboard,
} from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function TeamMembersPage() {
  const {
    isLoading,
    currentProject,
    addMember,
    updateMemberSalary,
    removeMember,
    chainId,
  } = useWeb3();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  // Form states
  const [newWallet, setNewWallet] = useState('');
  const [newSalary, setNewSalary] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const currency = networkInfo?.currency || 'ETH';

  const teamMembers = currentProject?.teamMembers || [];

  // Filter members based on search
  const filteredMembers = teamMembers.filter(
    (member) =>
      member.wallet.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddMember = async () => {
    if (!isValidAddress(newWallet)) {
      toast.error('Please enter a valid Ethereum address');
      return;
    }
    if (!isValidEthAmount(newSalary)) {
      toast.error('Please enter a valid salary amount');
      return;
    }

    setIsSubmitting(true);
    try {
      await addMember(newWallet, newSalary);
      setIsAddModalOpen(false);
      setNewWallet('');
      setNewSalary('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateSalary = async () => {
    if (!selectedMember) return;
    if (!isValidEthAmount(editSalary)) {
      toast.error('Please enter a valid salary amount');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateMemberSalary(selectedMember, editSalary);
      setIsEditModalOpen(false);
      setSelectedMember(null);
      setEditSalary('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!selectedMember) return;

    setIsSubmitting(true);
    try {
      await removeMember(selectedMember);
      setIsDeleteModalOpen(false);
      setSelectedMember(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (wallet: string, currentSalary: bigint) => {
    setSelectedMember(wallet);
    setEditSalary(formatEth(currentSalary));
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (wallet: string) => {
    setSelectedMember(wallet);
    setIsDeleteModalOpen(true);
  };

  const handleCopyAddress = async (address: string) => {
    const success = await copyToClipboard(address);
    if (success) {
      toast.success('Address copied to clipboard');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Team Members</h1>
          <p className="text-dark-400">Loading team data...</p>
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <TeamMemberSkeleton key={i} />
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
          <h1 className="text-2xl font-bold text-white mb-2">Team Members</h1>
          <p className="text-dark-400">Manage your team's wallet addresses and salaries</p>
        </div>
        <Card className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <ExclamationTriangleIcon className="w-8 h-8 text-accent-amber" />
          </div>
          <h3 className="text-white font-semibold mb-2">No Project Selected</h3>
          <p className="text-dark-400 text-sm mb-6">
            Please select or create a project first to manage team members.
          </p>
          <Link href="/dashboard">
            <Button variant="primary">Go to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  // Not a manager - show read-only view
  if (!currentProject.isManager) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Team Members</h1>
          <p className="text-dark-400">
            View team members in <span className="text-primary-400">{currentProject.name}</span>
          </p>
        </div>

        <Card className="bg-accent-cyan/5 border-accent-cyan/20">
          <div className="flex items-center gap-3">
            <ShieldCheckIcon className="w-6 h-6 text-accent-cyan" />
            <div className="text-dark-300 text-sm">
              You are a member of this project. Only managers can add or edit team members.
            </div>
          </div>
        </Card>

        {teamMembers.length === 0 ? (
          <Card className="text-center py-12">
            <p className="text-dark-400">No team members in this project yet.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {teamMembers.map((member, index) => (
              <motion.div
                key={member.wallet}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card>
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${addressToGradient(
                        member.wallet
                      )} flex items-center justify-center text-white font-bold`}
                    >
                      {member.wallet.slice(2, 4).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-white font-medium">
                        {formatAddress(member.wallet, 6)}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={member.isActive ? 'success' : 'error'} size="sm">
                          {member.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-semibold">
                        {formatEth(member.salary)} {currency}
                      </div>
                      <div className="text-dark-500 text-sm">Monthly salary</div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Manager view
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Team Members</h1>
          <p className="text-dark-400">
            Manage team for <span className="text-primary-400">{currentProject.name}</span>
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<UserPlusIcon className="w-5 h-5" />}
        >
          Add Member
        </Button>
      </div>

      {/* Search */}
      <Input
        placeholder="Search by wallet address..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        leftIcon={<MagnifyingGlassIcon className="w-5 h-5" />}
      />

      {/* Members List */}
      {filteredMembers.length === 0 ? (
        <Card className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <UserPlusIcon className="w-8 h-8 text-dark-500" />
          </div>
          <h3 className="text-white font-semibold mb-2">
            {teamMembers.length === 0 ? 'No Team Members Yet' : 'No Results Found'}
          </h3>
          <p className="text-dark-400 text-sm mb-6">
            {teamMembers.length === 0
              ? 'Add your first team member to get started with payroll.'
              : 'Try a different search query.'}
          </p>
          {teamMembers.length === 0 && (
            <Button
              variant="primary"
              onClick={() => setIsAddModalOpen(true)}
              leftIcon={<UserPlusIcon className="w-5 h-5" />}
            >
              Add First Member
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredMembers.map((member, index) => (
            <motion.div
              key={member.wallet}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="hover:border-dark-600/50">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Avatar & Address */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${addressToGradient(
                        member.wallet
                      )} flex items-center justify-center text-white font-bold`}
                    >
                      {member.wallet.slice(2, 4).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <button
                        onClick={() => handleCopyAddress(member.wallet)}
                        className="text-white font-medium hover:text-primary-400 transition-colors truncate block"
                        title="Click to copy"
                      >
                        {formatAddress(member.wallet, 6)}
                      </button>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={member.isActive ? 'success' : 'error'} size="sm">
                          {member.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <span className="text-dark-500 text-xs">
                          Last paid: {formatDate(member.lastPaidAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Salary */}
                  <div className="sm:text-right">
                    <div className="text-white font-semibold">
                      {formatEth(member.salary)} {currency}
                    </div>
                    <div className="text-dark-500 text-sm">Monthly salary</div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(member.wallet, member.salary)}
                      className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
                      title="Edit salary"
                    >
                      <PencilSquareIcon className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => openDeleteModal(member.wallet)}
                      className="p-2 rounded-lg text-dark-400 hover:text-accent-rose hover:bg-accent-rose/10 transition-colors"
                      title="Remove member"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Summary */}
      {teamMembers.length > 0 && (
        <Card className="bg-primary-500/5 border-primary-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-dark-400 text-sm">Total Monthly Payroll</div>
              <div className="text-2xl font-bold text-white">
                {formatEth(
                  teamMembers.reduce(
                    (acc, m) => (m.isActive ? acc + m.salary : acc),
                    BigInt(0)
                  )
                )}{' '}
                {currency}
              </div>
            </div>
            <div className="text-dark-400 text-sm">
              {teamMembers.filter((m) => m.isActive).length} active member
              {teamMembers.filter((m) => m.isActive).length !== 1 ? 's' : ''}
            </div>
          </div>
        </Card>
      )}

      {/* Add Member Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Team Member"
        description="Enter the wallet address and monthly salary for the new team member."
      >
        <div className="space-y-4 mt-4">
          <Input
            label="Wallet Address"
            placeholder="0x..."
            value={newWallet}
            onChange={(e) => setNewWallet(e.target.value)}
            error={newWallet && !isValidAddress(newWallet) ? 'Invalid address' : undefined}
          />
          <Input
            label={`Monthly Salary (${currency})`}
            type="number"
            step="0.001"
            placeholder="0.0"
            value={newSalary}
            onChange={(e) => setNewSalary(e.target.value)}
            error={
              newSalary && !isValidEthAmount(newSalary)
                ? 'Invalid amount'
                : undefined
            }
          />
          <div className="flex gap-3 justify-end mt-6">
            <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddMember}
              isLoading={isSubmitting}
              disabled={!isValidAddress(newWallet) || !isValidEthAmount(newSalary)}
            >
              Add Member
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Salary Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Update Salary"
        description={`Update the monthly salary for ${formatAddress(selectedMember || '')}`}
      >
        <div className="space-y-4 mt-4">
          <Input
            label={`New Monthly Salary (${currency})`}
            type="number"
            step="0.001"
            placeholder="0.0"
            value={editSalary}
            onChange={(e) => setEditSalary(e.target.value)}
            error={
              editSalary && !isValidEthAmount(editSalary)
                ? 'Invalid amount'
                : undefined
            }
          />
          <div className="flex gap-3 justify-end mt-6">
            <Button variant="ghost" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleUpdateSalary}
              isLoading={isSubmitting}
              disabled={!isValidEthAmount(editSalary)}
            >
              Update Salary
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Remove Team Member"
        size="sm"
      >
        <div className="mt-4">
          <p className="text-dark-300 mb-6">
            Are you sure you want to remove{' '}
            <span className="text-white font-medium">
              {formatAddress(selectedMember || '')}
            </span>{' '}
            from the team? This action cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleRemoveMember}
              isLoading={isSubmitting}
            >
              Remove Member
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
