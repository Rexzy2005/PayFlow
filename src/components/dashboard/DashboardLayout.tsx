'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  UsersIcon,
  CurrencyDollarIcon,
  ClockIcon,
  WalletIcon,
  Cog6ToothIcon,
  ArrowLeftOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useWeb3 } from '@/context/Web3Context';
import { formatAddress, formatEth } from '@/lib/utils';
import { getNetworkInfo } from '@/lib/contract';

interface DashboardLayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: HomeIcon },
  { name: 'Team Members', href: '/dashboard/team', icon: UsersIcon },
  { name: 'Run Payroll', href: '/dashboard/payroll', icon: CurrencyDollarIcon },
  { name: 'Wallet', href: '/dashboard/deposit', icon: WalletIcon },
  { name: 'History', href: '/dashboard/history', icon: ClockIcon },
  { name: 'Settings', href: '/dashboard/settings', icon: Cog6ToothIcon },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const {
    isConnected,
    address,
    chainId,
    walletBalance,
    currentProject,
    disconnectWallet,
  } = useWeb3();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const isManager = currentProject?.isManager || false;

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-dark-950/80 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-y-0 left-0 z-50 w-72 bg-dark-900 border-r border-dark-800 lg:hidden"
          >
            <SidebarContent
              pathname={pathname}
              isManager={isManager}
              onClose={() => setSidebarOpen(false)}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:w-72 lg:block bg-dark-900 border-r border-dark-800">
        <SidebarContent pathname={pathname} isManager={isManager} />
      </aside>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            {/* Mobile menu button */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>

            {/* Wallet Balance */}
            <div className="hidden sm:flex items-center gap-6">
              <div className="text-sm">
                <span className="text-dark-400">Wallet Balance:</span>
                <span className="ml-2 text-white font-semibold">
                  {formatEth(walletBalance)} {networkInfo?.currency || 'ETH'}
                </span>
              </div>
              {currentProject && (
                <div className="text-sm">
                  <span className="text-dark-400">Project:</span>
                  <span className="ml-2 text-primary-400 font-medium">
                    {currentProject.name}
                  </span>
                </div>
              )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {/* Network Badge */}
              {networkInfo && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-dark-800/50 border border-dark-700 rounded-lg">
                  <div className="w-2 h-2 bg-accent-emerald rounded-full animate-pulse" />
                  <span className="text-dark-300 text-sm">{networkInfo.name}</span>
                </div>
              )}

              {/* Wallet Address */}
              {isConnected && address && (
                <div className="flex items-center gap-3">
                  <div className="hidden sm:block text-right">
                    <div className="text-white font-medium text-sm">
                      {formatAddress(address)}
                    </div>
                    {isManager && (
                      <div className="text-primary-400 text-xs">Manager</div>
                    )}
                  </div>
                  <button
                    onClick={disconnectWallet}
                    className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
                    title="Disconnect wallet"
                  >
                    <ArrowLeftOnRectangleIcon className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

interface SidebarContentProps {
  pathname: string;
  isManager: boolean;
  onClose?: () => void;
}

function SidebarContent({ pathname, isManager, onClose }: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-6 border-b border-dark-800">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <span className="text-xl font-bold text-white">PayFlow</span>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`
                flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                ${
                  isActive
                    ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20'
                    : 'text-dark-400 hover:text-white hover:bg-dark-800/50'
                }
              `}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
              {isActive && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute left-0 w-1 h-8 bg-primary-500 rounded-r-full"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-4 border-t border-dark-800">
        <div className="bg-gradient-to-br from-primary-500/10 to-accent-cyan/10 rounded-xl p-4 border border-primary-500/20">
          <h4 className="text-white font-semibold text-sm mb-1">Need Help?</h4>
          <p className="text-dark-400 text-xs mb-3">
            Check out our documentation for guides and tutorials.
          </p>
          <a
            href="https://docs.soliditylang.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-400 text-xs font-medium hover:text-primary-300 transition-colors"
          >
            View Documentation →
          </a>
        </div>
      </div>
    </div>
  );
}
