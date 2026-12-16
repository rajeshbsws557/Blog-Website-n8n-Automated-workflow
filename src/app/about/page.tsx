"use client";

import { motion } from "framer-motion";
import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.dailydeveloperinsights.tech";

// Organization JSON-LD schema for E-E-A-T and AdSense
function OrganizationJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Daily Developer Insights",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: [
      "https://rajeshbiswas.me",
      "https://github.com/rajeshbsws557",
    ],
    founder: {
      "@type": "Person",
      name: "Rajesh Biswas",
      url: "https://rajeshbiswas.me",
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: "contact@dailydeveloperinsights.tech",
      contactType: "customer service",
      availableLanguage: "English",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

const VALUES = [
  {
    icon: "🛠️",
    title: "Built, Not Just Reported",
    description:
      "Posts come from real projects I build and maintain — Flutter apps, Next.js platforms, Supabase backends, and n8n automations — with the mistakes and fixes included.",
  },
  {
    icon: "🧠",
    title: "First-Hand Experience",
    description:
      "I write about what I actually use day to day as Head of IT at Bosmogram and BU ISSF and founder of TrickApps, not surface-level summaries of other people's work.",
  },
  {
    icon: "🌍",
    title: "Full-Stack Perspective",
    description:
      "From mobile apps with Flutter and Dart to web platforms, cloud infrastructure, and automation — the whole stack, from one developer's desk in Barishal, Bangladesh.",
  },
  {
    icon: "🎯",
    title: "Actionable Insights",
    description:
      "Practical tutorials and build logs you can apply to your own projects, with code and examples from real builds.",
  },
];

export default function AboutPage() {
  return (
    <>
      <OrganizationJsonLd />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-16"
      >
        <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-accent/10 text-accent border border-accent/20 mb-6">
          About
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold gradient-text mb-6">
          Daily Developer Insights
        </h1>
        <p className="text-lg text-muted max-w-2xl mx-auto leading-relaxed">
          Practical tutorials and build logs from Rajesh Biswas, a
          Full-Stack, Mobile &amp; Cloud Systems Developer in Barishal,
          Bangladesh.
        </p>
      </motion.div>

      {/* Mission */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mb-16"
      >
        <div className="rounded-2xl border border-border/50 bg-card/50 p-8 sm:p-10">
          <h2 className="text-2xl font-bold text-foreground mb-4">
            Why This Blog Exists
          </h2>
          <div className="space-y-4 text-muted leading-relaxed">
            <p>
              I&apos;m <strong className="text-foreground">Rajesh Biswas</strong>, a
              third-year Computer Science and Engineering student at the
              University of Barishal, Head of IT at Bosmogram and at BU ISSF,
              and the founder of TrickApps. Daily Developer Insights is where
              I share my work in the open: what I build, what breaks, and how
              I fix it.
            </p>
            <p>
              Expect tutorials and build logs covering{" "}
              <strong className="text-foreground">Flutter and Dart</strong>,{" "}
              <strong className="text-foreground">Next.js</strong>,{" "}
              <strong className="text-foreground">Supabase and PostgreSQL</strong>,{" "}
              <strong className="text-foreground">Firebase</strong>,{" "}
              <strong className="text-foreground">cloud infrastructure</strong>, and{" "}
              <strong className="text-foreground">n8n automation</strong> — the tools I use to
              ship real software for real organisations while studying.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Values */}
      <motion.section
        initial="hidden"
        animate="visible"
        className="mb-16"
      >
        <h2 className="text-2xl font-bold text-foreground mb-8 text-center">
          How I Work
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {VALUES.map((value, i) => (
            <motion.div
              key={value.title}
              custom={i}
              variants={fadeUp}
              className="rounded-xl border border-border/50 bg-card/50 p-6 hover:border-accent/30 transition-colors"
            >
              <div className="text-3xl mb-3">{value.icon}</div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {value.title}
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                {value.description}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* E-E-A-T: Experience & Expertise */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="mb-16"
      >
        <div className="rounded-2xl border border-border/50 bg-card/50 p-8 sm:p-10">
          <h2 className="text-2xl font-bold text-foreground mb-4">
            About the Author
          </h2>
          <div className="space-y-4 text-muted leading-relaxed">
            <p>
              I build cross-platform mobile apps with Flutter, web platforms
              and admin dashboards with Next.js, and backend systems with
              Supabase, PostgreSQL, and Firebase, plus the cloud
              infrastructure and automation that keeps them running. If a
              post describes a project, it is a project I built or worked
              on. If a tool is recommended, it is a tool I use.
            </p>
            <p>
              <strong className="text-foreground">Editorial policy:</strong> posts are
              written from first-hand building experience. AI tools may assist
              with drafting, editing, and images; topics, claims, and final
              text are reviewed by me before publishing. Errors are corrected
              openly, and material updates are noted on the article. No
              fabricated author personas, credentials, or anecdotes — ever.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Contact */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <div className="rounded-2xl border border-border/50 bg-card/50 p-8 sm:p-10 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">
            Get in Touch
          </h2>
          <p className="text-muted leading-relaxed mb-6 max-w-xl mx-auto">
            Have a question, feedback, or a project in mind? I&apos;d love to
            hear from you. Reach out and I&apos;ll get back to you as soon as I
            can. You can also see more of my work at{" "}
            <a
              href="https://rajeshbiswas.me"
              className="text-accent hover:underline"
            >
              rajeshbiswas.me
            </a>
            .
          </p>
          <a
            href="mailto:contact@dailydeveloperinsights.tech"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-accent to-accent-secondary text-white font-semibold hover:shadow-lg hover:shadow-accent/25 transition-all"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
            contact@dailydeveloperinsights.tech
          </a>
        </div>
      </motion.section>
      </div>
    </>
  );
}
