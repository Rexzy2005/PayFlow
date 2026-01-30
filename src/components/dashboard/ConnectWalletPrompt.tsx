'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useWeb3 } from '@/context/Web3Context';
import Button from '@/components/ui/Button';

export default function ConnectWalletPrompt() {
  const router = useRouter();
  const { isConnected, connectWallet, isConnecting } = useWeb3();

  useEffect(() => {
    if (isConnected) {
      router.refresh();
    }
  }, [isConnected, router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center"
      >
        {/* Icon */}
        <div className="w-20 h-20 mx-auto mb-6 bg-primary-500/10 rounded-2xl flex items-center justify-center">
          <svg
            className="w-10 h-10 text-primary-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
            />
          </svg>
        </div>

        {/* Text */}
        <h1 className="text-2xl font-bold text-white mb-2">
          Connect Your Wallet
        </h1>
        <p className="text-dark-400 mb-8">
          Connect your wallet to access the PayFlow dashboard and manage your team's payroll.
        </p>

        {/* Connect Button */}
        <Button
          variant="primary"
          size="lg"
          onClick={connectWallet}
          isLoading={isConnecting}
          className="w-full"
        >
          {isConnecting ? 'Connecting...' : 'Connect Wallet'}
        </Button>

        {/* Supported Wallets */}
        <div className="mt-8">
          <p className="text-dark-500 text-sm mb-4">Supported Wallets</p>
          <div className="flex items-center justify-center gap-6">
            {/* MetaMask */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-dark-800 rounded-xl flex items-center justify-center">
                <svg viewBox="0 0 40 40" className="w-8 h-8">
                  <path
                    fill="#E17726"
                    d="M35.9,6.4l-12.7,9.4l2.4-5.6L35.9,6.4z"
                  />
                  <path
                    fill="#E27625"
                    d="M4.1,6.4l12.6,9.5l-2.3-5.7L4.1,6.4z M30.8,27.3l-3.4,5.2l7.3,2l2.1-7.1L30.8,27.3z M3.2,27.4l2.1,7.1l7.3-2l-3.4-5.2L3.2,27.4z"
                  />
                  <path
                    fill="#E27625"
                    d="M12.2,17.8l-2,3.1l7.2,0.3l-0.3-7.7L12.2,17.8z M27.8,17.8l-5-4.4l-0.2,7.8l7.2-0.3L27.8,17.8z M12.6,32.5l4.4-2.1l-3.8-3L12.6,32.5z M23,30.4l4.4,2.1l-0.6-5.1L23,30.4z"
                  />
                  <path
                    fill="#D5BFB2"
                    d="M27.4,32.5l-4.4-2.1l0.4,2.9l0,1.2L27.4,32.5z M12.6,32.5l4,2l0-1.2l0.3-2.9L12.6,32.5z"
                  />
                  <path
                    fill="#233447"
                    d="M16.7,25.9l-3.6-1.1l2.6-1.2L16.7,25.9z M23.3,25.9l1-2.2l2.6,1.2L23.3,25.9z"
                  />
                  <path
                    fill="#CC6228"
                    d="M12.6,32.5l0.7-5.2l-4.1,0.1L12.6,32.5z M26.7,27.3l0.7,5.2l3.4-5.1L26.7,27.3z M29.8,20.9l-7.2,0.3l0.7,3.7l1-2.2l2.6,1.2L29.8,20.9z M13.1,23.9l2.6-1.2l1,2.2l0.7-3.7l-7.2-0.3L13.1,23.9z"
                  />
                  <path
                    fill="#E27525"
                    d="M10.2,20.9l3,5.8l-0.1-2.8L10.2,20.9z M26.9,23.9l-0.1,2.8l3-5.8L26.9,23.9z M17.4,21.2l-0.7,3.7l0.9,4.4l0.2-5.8L17.4,21.2z M22.6,21.2l-0.4,2.3l0.1,5.8l0.9-4.4L22.6,21.2z"
                  />
                  <path
                    fill="#F5841F"
                    d="M23.3,24.9l-0.9,4.4l0.6,0.5l3.8-3l0.1-2.8L23.3,24.9z M13.1,23.9l0.1,2.8l3.8,3l0.6-0.5l-0.9-4.4L13.1,23.9z"
                  />
                  <path
                    fill="#C0AC9D"
                    d="M23.4,34.5l0-1.2l-0.3-0.3h-6.1l-0.3,0.3l0,1.2l-4-2l1.4,1.2l2.8,2h6.2l2.8-2l1.4-1.2L23.4,34.5z"
                  />
                  <path
                    fill="#161616"
                    d="M23,30.4l-0.6-0.5h-4.7l-0.6,0.5l-0.3,2.9l0.3-0.3h6.1l0.3,0.3L23,30.4z"
                  />
                  <path
                    fill="#763E1A"
                    d="M36.5,7l1.1-5.3L35.9,0l-12.9,9.5l5,4.2l7.1,2.1l1.6-1.8l-0.7-0.5l1.1-1l-0.8-0.6l1.1-0.8L36.5,7z M2.4,1.7L3.5,7L2.5,7.6l1.1,0.8l-0.8,0.6l1.1,1l-0.7,0.5l1.6,1.8l7.1-2.1l5-4.2L4.1,0L2.4,1.7z"
                  />
                  <path
                    fill="#F5841F"
                    d="M35.1,15.8l-7.1-2.1l2.2,3.2l-3,5.8l3.9-0.1h5.8L35.1,15.8z M12.2,13.7l-7.1,2.1l-1.8,7l5.8,0.1l3.9,0.1l-3-5.8L12.2,13.7z M22.6,21.2l0.5-8.1l2.1-5.8h-10.2l2.1,5.8l0.5,8.1l0.1,2.3l0,5.8h4.7l0-5.8L22.6,21.2z"
                  />
                </svg>
              </div>
              <span className="text-dark-400 text-xs">MetaMask</span>
            </div>
            
            {/* WalletConnect */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-dark-800 rounded-xl flex items-center justify-center">
                <svg viewBox="0 0 40 40" className="w-8 h-8">
                  <path
                    fill="#3B99FC"
                    d="M10.2,14.8c5.4-5.3,14.2-5.3,19.6,0l0.7,0.6c0.3,0.3,0.3,0.7,0,1l-2.3,2.2c-0.1,0.1-0.4,0.1-0.5,0l-0.9-0.9c-3.8-3.7-9.9-3.7-13.6,0l-1,1c-0.1,0.1-0.4,0.1-0.5,0l-2.3-2.2c-0.3-0.3-0.3-0.7,0-1L10.2,14.8z M33.1,18l2,2c0.3,0.3,0.3,0.7,0,1l-9.2,9c-0.3,0.3-0.7,0.3-1,0l-6.5-6.4c-0.1-0.1-0.2-0.1-0.3,0l-6.5,6.4c-0.3,0.3-0.7,0.3-1,0l-9.2-9c-0.3-0.3-0.3-0.7,0-1l2-2c0.3-0.3,0.7-0.3,1,0l6.5,6.4c0.1,0.1,0.2,0.1,0.3,0l6.5-6.4c0.3-0.3,0.7-0.3,1,0l6.5,6.4c0.1,0.1,0.2,0.1,0.3,0l6.5-6.4C32.4,17.7,32.8,17.7,33.1,18z"
                  />
                </svg>
              </div>
              <span className="text-dark-400 text-xs">WalletConnect</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
