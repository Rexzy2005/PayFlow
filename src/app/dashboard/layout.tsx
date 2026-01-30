'use client';

import { useWeb3 } from '@/context/Web3Context';
import { DashboardLayout, ConnectWalletPrompt } from '@/components/dashboard';
import { ReactNode } from 'react';

export default function DashboardRootLayout({ children }: { children: ReactNode }) {
  const { isConnected } = useWeb3();

  if (!isConnected) {
    return <ConnectWalletPrompt />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
