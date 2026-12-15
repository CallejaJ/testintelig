"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { t } from "@/lib/strings";
import { BRAND, SITE_NAME } from "@/lib/site";
import ThemeToggle from "./ThemeToggle";
import Breadcrumbs from "./Breadcrumbs";

export default function SiteHeader() {
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand-row" aria-label={SITE_NAME}>
            <motion.img
              className="brand-logo"
              src="/images/logo.svg"
              alt=""
              initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
            />
            <span className="header-title">
              {BRAND.lead}
              <span className="header-title-accent">{BRAND.accent}</span>
            </span>
            <span className="beta-badge">Beta</span>
          </Link>
          <div className="header-actions">
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="page-intro">
        <Breadcrumbs />
        <motion.p
          className="header-legend"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          {t.legend} <Link href="/metodo">{t.methodLink}</Link>.
        </motion.p>
      </div>
    </>
  );
}
