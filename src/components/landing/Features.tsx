'use client';

import { motion } from 'framer-motion';
import {
  ShieldCheckIcon,
  EyeIcon,
  CursorArrowRaysIcon,
  LockClosedIcon,
  UsersIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

const features = [
  {
    icon: ShieldCheckIcon,
    title: 'Trust-Minimized Payouts',
    description:
      'Smart contract holds funds and executes payments. No need to trust a central party.',
    gradient: 'from-primary-500 to-purple-500',
  },
  {
    icon: EyeIcon,
    title: 'On-Chain Transparency',
    description:
      'Every transaction is visible on the blockchain. Full audit trail for all payments.',
    gradient: 'from-accent-cyan to-blue-500',
  },
  {
    icon: CursorArrowRaysIcon,
    title: 'One-Click Payroll',
    description:
      'Execute payroll for your entire team with a single transaction. Simple and efficient.',
    gradient: 'from-accent-emerald to-green-500',
  },
  {
    icon: LockClosedIcon,
    title: 'Secure Smart Contract',
    description:
      'Battle-tested code with reentrancy guards and access controls. Your funds are safe.',
    gradient: 'from-accent-amber to-orange-500',
  },
  {
    icon: UsersIcon,
    title: 'DAO-Ready',
    description:
      'Perfect for decentralized teams. Integrate with multi-sig wallets and governance.',
    gradient: 'from-pink-500 to-rose-500',
  },
  {
    icon: ClockIcon,
    title: 'Time-Locked Payouts',
    description:
      'Built-in cooldown periods prevent accidental double payments and ensure fair scheduling.',
    gradient: 'from-indigo-500 to-violet-500',
  },
];

export default function Features() {
  return (
    <section id="features" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="text-primary-400 text-sm font-semibold uppercase tracking-wider">
            Why PayFlow
          </span>
          <h2 className="text-4xl sm:text-5xl font-bold text-white mt-2 mb-4">
            Key Features
          </h2>
          <p className="text-dark-300 text-lg max-w-2xl mx-auto">
            Everything you need to manage payroll for your Web3 team, built with security and transparency in mind.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group"
            >
              <div className="h-full bg-dark-900/50 backdrop-blur-sm border border-dark-700/50 rounded-2xl p-6 hover:border-dark-600/50 transition-all duration-300">
                {/* Icon */}
                <div
                  className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} p-3 mb-5 group-hover:scale-110 transition-transform duration-300`}
                >
                  <feature.icon className="w-full h-full text-white" />
                </div>

                {/* Content */}
                <h3 className="text-lg font-semibold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-dark-400 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
