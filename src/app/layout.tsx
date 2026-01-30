import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Web3Provider } from '@/context/Web3Context';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'PayFlow | Web3 Payroll Platform',
  description: 'Automated, trustless payroll for Web3 teams and DAOs. Secure, transparent, and efficient on-chain salary management.',
  keywords: ['Web3', 'Payroll', 'DAO', 'Ethereum', 'Smart Contract', 'Salary', 'Crypto'],
  authors: [{ name: 'PayFlow Team' }],
  openGraph: {
    title: 'PayFlow | Web3 Payroll Platform',
    description: 'Automated, trustless payroll for Web3 teams and DAOs.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Web3Provider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1e293b',
                color: '#f8fafc',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '16px',
              },
              success: {
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#f8fafc',
                },
              },
              error: {
                iconTheme: {
                  primary: '#f43f5e',
                  secondary: '#f8fafc',
                },
              },
            }}
          />
        </Web3Provider>
      </body>
    </html>
  );
}
