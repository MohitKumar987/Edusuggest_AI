"use client"

import { motion } from "framer-motion"

export default function HowItWorks() {
  const steps = [
    { num: "01", title: "Sign Up", desc: "Create your account in seconds and set your learning goals." },
    { num: "02", title: "Fill Details", desc: "Provide basic information about yourself and your learning preferences." },
    { num: "03", title: "Get Recommendations", desc: "Receive AI-powered course suggestions tailored to you." },
    { num: "04", title: "Learn & Progress", desc: "Track your journey and celebrate your achievements." },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  }

  const stepVariants = {
    hidden: { opacity: 0, x: -30 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.6 },
    },
  }

  return (
    <section className="min-h-screen flex items-center justify-center px-4 py-20 bg-gradient-to-br from-[var(--color-muted)] to-[var(--color-bg)]">
      <div className="max-w-6xl w-full">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-5xl font-bold text-balance">How It Works</h2>
          <p className="mt-4 text-lg text-[color-mix(in_oklab,var(--color-fg),transparent_30%)]">
            Three simple steps to start your learning journey
          </p>
        </motion.div>

        <motion.div
          className="grid md:grid-cols-2 gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {steps.map((step, idx) => (
            <motion.div
              key={idx}
              className="card hover:shadow-lg transition-all duration-300 relative"
              variants={stepVariants}
              whileHover={{ x: 8 }}
            >
              <div className="flex items-start gap-6">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-16 w-16 rounded-lg bg-[var(--color-primary)] text-[var(--color-bg)] font-bold text-xl">
                    {step.num}
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{step.title}</h3>
                  <p className="mt-2 text-[color-mix(in_oklab,var(--color-fg),transparent_30%)]">{step.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
