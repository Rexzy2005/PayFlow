'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useWeb3 } from '@/context/Web3Context';
import Button from '@/components/ui/Button';
import { formatAddress } from '@/lib/utils';

export default function Navbar() {
  const { isConnected, address, connectWallet, isConnecting } = useWeb3();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-dark-900/70 backdrop-blur-xl border-b border-dark-700/50 shadow-lg shadow-dark-950/20'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="relative">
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
              <div className="absolute -inset-1 bg-primary-500/20 rounded-xl blur-lg -z-10" />
            </div>
            <span className="text-xl font-bold text-white">PayFlow</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="#features"
              className="text-dark-300 hover:text-white transition-colors"
            >
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="text-dark-300 hover:text-white transition-colors"
            >
              How it Works
            </Link>
            <Link
              href="#security"
              className="text-dark-300 hover:text-white transition-colors"
            >
              Security
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-dark-300 hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center gap-4">
            {isConnected ? (
              <Link href="/dashboard">
                <Button variant="primary" size="sm">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-accent-emerald rounded-full animate-pulse" />
                    {formatAddress(address || '')}
                  </span>
                </Button>
              </Link>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={connectWallet}
                isLoading={isConnecting}
              >
                Connect Wallet
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.nav>
  );
}
