'use client';

import { motion } from 'framer-motion';
import {
  ShieldCheckIcon,
  ClockIcon,
  LockClosedIcon,
  DocumentCheckIcon,
} from '@heroicons/react/24/outline';

const securityFeatures = [
  {
    icon: ShieldCheckIcon,
    title: 'Reentrancy Protection',
    description:
      'The contract uses reentrancy guards to prevent malicious contracts from draining funds through recursive calls.',
  },
  {
    icon: ClockIcon,
    title: 'Time-Locked Payouts',
    description:
      'Built-in cooldown periods between payroll executions prevent accidental or malicious double payments.',
  },
  {
    icon: LockClosedIcon,
    title: 'Owner-Only Access',
    description:
      'Critical functions like adding team members and executing payroll are restricted to the contract owner.',
  },
  {
    icon: DocumentCheckIcon,
    title: 'Transparent Audit Trail',
    description:
      'Every action emits events on the blockchain, creating a permanent, verifiable record of all operations.',
  },
];

export default function Security() {
  return (
    <section id="security" className="py-24 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-500/5 rounded-full filter blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-accent-emerald text-sm font-semibold uppercase tracking-wider">
              Battle-Tested Security
            </span>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mt-2 mb-6">
              Built with Security First
            </h2>
            <p className="text-dark-300 text-lg mb-8">
              We take security seriously. Our smart contracts are designed following best practices and include multiple layers of protection to keep your funds safe.
            </p>

            {/* Security Badge */}
            <div className="inline-flex items-center gap-3 px-4 py-3 bg-accent-emerald/10 border border-accent-emerald/30 rounded-xl">
              <ShieldCheckIcon className="w-6 h-6 text-accent-emerald" />
              <div>
                <div className="text-accent-emerald font-semibold">Secure by Design</div>
                <div className="text-dark-400 text-sm">Following Solidity best practices</div>
              </div>
            </div>
          </motion.div>

          {/* Right Content - Security Features */}
          <div className="space-y-4">
            {securityFeatures.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-dark-900/50 backdrop-blur-sm border border-dark-700/50 rounded-xl p-5 hover:border-dark-600/50 transition-all duration-300"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                    <feature.icon className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
                    <p className="text-dark-400 text-sm">{feature.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
