"use client"

import { motion } from "framer-motion"
import { Link } from "react-router-dom"

export default function CTASection() {
  return (
    <section className="min-h-screen flex items-center justify-center px-4 py-20 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] relative overflow-hidden">
      <motion.div
        className="absolute top-0 left-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl"
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 8, repeat: Number.POSITIVE_INFINITY }}
      />
      <motion.div
        className="absolute bottom-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl"
        animate={{ scale: [1.2, 1, 1.2] }}
        transition={{ duration: 8, repeat: Number.POSITIVE_INFINITY, delay: 1 }}
      />

      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <motion.h2
          className="text-4xl md:text-5xl font-bold text-white text-balance"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          Ready to Transform Your Learning?
        </motion.h2>

        <motion.p
          className="mt-6 text-lg md:text-xl text-white opacity-90 text-pretty"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
        >
          Join thousands of learners who are already achieving their goals with AI-powered recommendations.
        </motion.p>

        <motion.div
          className="mt-10 flex items-center justify-center gap-4 flex-wrap"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
        >
          <Link
            className="inline-flex items-center justify-center rounded-md px-8 py-3 font-medium bg-white text-[var(--color-primary)] hover:shadow-lg transition-shadow"
            to="/register"
          >
            Start Learning Today
          </Link>
          <Link
            className="inline-flex items-center justify-center rounded-md px-8 py-3 font-medium border-2 border-white text-white hover:bg-white hover:bg-opacity-10 transition-colors"
            to="/login"
          >
            Sign In
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
