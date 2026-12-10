import Seo from "../lib/Seo";
import { FAQ_CATEGORIES, FAQ_FLAT } from "../data/faqs";
import FaqAccordion from "../components/FaqAccordion";
import NodeBackground from "../components/NodeBackground";
import { Fx, SectionHead } from "../components/ui";
import PersonaFrame from "../components/PersonaFrame";
import investorA from "../assets/people/crypto.jpg";

const jsonLd = {
 "@context": "https://schema.org",
 "@type": "FAQPage",
 mainEntity: FAQ_FLAT.map((f) => ({
 "@type": "Question",
 name: f.q,
 acceptedAnswer: { "@type": "Answer", text: f.a },
 })),
};

export default function Faq() {
 return (
 <>
 <Seo
 title="FAQ | SBX Prime"
 description="Everything investors ask about SBX Prime: eligibility, the pledge process, ERC-3643 tokens, rental distributions, the secondary market, custody, and risk."
 path="/faq"
 jsonLd={jsonLd}
 />
 <section className="relative overflow-hidden border-b border-hairline">
 <NodeBackground opacity={0.3} />
 <div className="shell relative grid items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr]">
 <SectionHead as="h1"
 title="Asked and answered."
 lede="If it isn't covered here, email hello@sbxprime.com, a human replies."
 />
 <Fx scale delay={120} className="hidden sm:block">
 <PersonaFrame src={investorA} alt="An SBX Prime investor" className="mx-auto max-w-[300px]" />
 </Fx>
 </div>
 </section>
 <section className="py-14">
 <div className="shell max-w-3xl space-y-12">
 {FAQ_CATEGORIES.map((cat, ci) => (
 <div key={cat.category}>
 <h2 className="mb-5 font-display text-sm font-bold uppercase tracking-[0.14em] text-brand-dark">{cat.category}</h2>
 <FaqAccordion items={cat.items} defaultOpen={ci === 0 ? 0 : -1} />
 </div>
 ))}
 <div className="rounded-2xl border border-hairline bg-white p-6">
 <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-brand-dark">Further reading</h2>
 <ul className="mt-4 space-y-2 text-[15px] text-ink/70">
 <li><a href="https://sbxtoken.com/learn/what-is-rwa-tokenization" target="_blank" rel="noopener" className="font-semibold text-brand-dark hover:underline">What is RWA tokenization?</a></li>
 <li><a href="https://sbxtoken.com/learn/erc-3643-vs-erc-20" target="_blank" rel="noopener" className="font-semibold text-brand-dark hover:underline">ERC-3643 vs ERC-20</a></li>
 </ul>
 <p className="mt-4 text-[13px] leading-relaxed text-ink/55">
 SBX Prime is part of the SUPERBLOCK ecosystem. The <a href="https://sbxtoken.com/" target="_blank" rel="noopener" className="font-semibold text-brand-dark hover:underline">$SBX token</a> is the ecosystem's ERC-20 utility token, used for fees, staking and governance. It is not a share in any property and gives no right to rent or yield; it is separate from the ERC-3643 property tokens SBX Prime issues.
 </p>
 </div>
 </div>
 </section>
 </>
 );
}
