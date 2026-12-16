"use client";

import { motion } from "motion/react";
import BlockArt from "@/components/BlockArt";
import { PLAN } from "@/lib/assessment/plan";
import { t } from "@/lib/strings";

/** The four test blocks, dealt in like cards when they scroll into view. */
export default function BlockCards() {
  return (
    <div className="block-cards">
      {PLAN.map((b, i) => (
        <motion.article
          key={b.id}
          className={`panel block-card block-${b.id}`}
          initial={{ opacity: 0, y: 40, rotate: i % 2 ? 4 : -4 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          whileHover={{ y: -8, rotate: i % 2 ? 1.2 : -1.2 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: i * 0.08 }}
        >
          <BlockArt id={b.id} />
          <div className="block-head">
            <span className="block-num">{String(i + 1).padStart(2, "0")}</span>
            <h3>{b.title}</h3>
          </div>
          <p className="panel-sub">{b.description}</p>
          <div className="block-meta">
            <span className="tag">{t.home.questions(b.levels.length)}</span>
            <span className="tag">{t.home.perItem(b.limitSec)}</span>
            {b.adaptive && <span className="tag accent">{t.home.adaptive}</span>}
          </div>
        </motion.article>
      ))}
    </div>
  );
}
