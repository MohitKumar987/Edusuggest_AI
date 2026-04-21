"use client"

import { motion } from "framer-motion"

export default function Features() {
  const items = [
    { title: "Personalized Learning", desc: "Recommendations that adapt to your activity and interests." },
    { title: "AI Analytics", desc: "Understand your strengths and areas to improve." },
    { title: "Progress Tracking", desc: "Visualize learning streaks and completion rates." },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6 },
    },
  }

  return (
    <section className="min-h-screen flex items-center justify-center px-4 py-20 bg-[var(--color-bg)]">
      <div className="max-w-6xl w-full">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-5xl font-bold text-balance">Why Choose Us?</h2>
          <p className="mt-4 text-lg text-[color-mix(in_oklab,var(--color-fg),transparent_30%)]">
            Powerful features designed for your success
          </p>
        </motion.div>

        <motion.div
          className="grid md:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {items.map((it) => (
            <motion.div
              key={it.title}
              className="card hover:shadow-lg hover:border-[var(--color-primary)] transition-all duration-300 cursor-pointer group"
              variants={itemVariants}
              whileHover={{ y: -8 }}
            >
              <div className="w-12 h-12 rounded-lg bg-[var(--color-primary)] opacity-20 group-hover:opacity-30 transition-opacity mb-4" />
              <h3 className="font-semibold text-lg">{it.title}</h3>
              <p className="mt-2 text-[color-mix(in_oklab,var(--color-fg),transparent_30%)]">{it.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
