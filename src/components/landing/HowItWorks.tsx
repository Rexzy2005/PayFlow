'use client';

import { motion } from 'framer-motion';
import {
  CurrencyDollarIcon,
  UserGroupIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';

const steps = [
  {
    number: '01',
    title: 'Fund Payroll Contract',
    description:
      'Deposit ETH into the smart contract. Funds are held securely on-chain until payroll is executed.',
    icon: CurrencyDollarIcon,
    color: 'from-primary-500 to-primary-600',
  },
  {
    number: '02',
    title: 'Set Team Salaries',
    description:
      'Add team members with their wallet addresses and monthly salaries. All data is stored transparently on-chain.',
    icon: UserGroupIcon,
    color: 'from-accent-cyan to-blue-500',
  },
  {
    number: '03',
    title: 'Execute Payroll',
    description:
      'One click pays everyone. Smart contract handles distribution, ensuring accuracy and preventing double payments.',
    icon: BoltIcon,
    color: 'from-accent-emerald to-green-500',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-500/5 to-transparent" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <span className="text-primary-400 text-sm font-semibold uppercase tracking-wider">
            Simple & Powerful
          </span>
          <h2 className="text-4xl sm:text-5xl font-bold text-white mt-2 mb-4">
            How It Works
          </h2>
          <p className="text-dark-300 text-lg max-w-2xl mx-auto">
            Get your Web3 payroll up and running in three simple steps. No complex setup, no intermediaries.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connection Line */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-dark-700 to-transparent -translate-y-1/2" />
          
          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.2 }}
                className="relative"
              >
                {/* Card */}
                <div className="bg-dark-900/50 backdrop-blur-sm border border-dark-700/50 rounded-2xl p-8 hover:border-dark-600/50 transition-all duration-300 group">
                  {/* Step Number */}
                  <div className="absolute -top-4 left-8 px-3 py-1 bg-dark-900 border border-dark-700 rounded-lg">
                    <span className="text-primary-400 font-mono font-bold text-sm">
                      {step.number}
                    </span>
                  </div>

                  {/* Icon */}
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} p-4 mb-6 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <step.icon className="w-full h-full text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                  <p className="text-dark-400 leading-relaxed">{step.description}</p>
                </div>

                {/* Arrow (except last) */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-6 z-10">
                    <svg
                      className="w-8 h-8 text-dark-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
