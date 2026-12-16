import Link from "next/link";
import BlockCards from "@/components/BlockCards";
import CountUp from "@/components/CountUp";
import HeroPuzzle from "@/components/HeroPuzzle";
import { PLAN, SCORED_ITEMS } from "@/lib/assessment/plan";
import { t } from "@/lib/strings";

export default function Home() {
  return (
    <div className="stack landing">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">{t.home.eyebrow}</span>
          <h1>
            {t.home.titleLead} <span className="shine">{t.home.titleAccent}</span>
          </h1>
          <p>{t.home.lead}</p>
          <div className="hero-actions">
            <Link href="/test" className="primary-link">
              {t.start}
            </Link>
            <Link href="/metodo" className="ghost-link">
              {t.home.howLink}
            </Link>
          </div>
          <dl className="hero-stats">
            <div>
              <dt>{t.home.statQuestions}</dt>
              <dd>
                <CountUp to={SCORED_ITEMS} />
              </dd>
            </div>
            <div>
              <dt>{t.home.statMinutes}</dt>
              <dd>
                <CountUp to={25} />
              </dd>
            </div>
            <div>
              <dt>{t.home.statBlocks}</dt>
              <dd>
                <CountUp to={PLAN.length} />
              </dd>
            </div>
          </dl>
        </div>
        <div className="hero-art">
          <HeroPuzzle />
        </div>
      </section>

      <section className="blocks" aria-labelledby="blocks-title">
        <h2 id="blocks-title">{t.home.blocksTitle}</h2>
        <BlockCards />
      </section>

      <div className="alert warn" role="note">
        <span>
          <strong>{t.home.beforeYouStart}</strong> {t.disclaimer}
        </span>
      </div>
    </div>
  );
}
