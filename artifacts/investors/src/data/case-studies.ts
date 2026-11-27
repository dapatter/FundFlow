import propertyImg from '@/assets/case-studies/property.jpg';
import technologyImg from '@/assets/case-studies/technology.jpg';
import fundImg from '@/assets/case-studies/fund.jpg';
import restructuringImg from '@/assets/case-studies/restructuring.jpg';

export type CaseStudy = {
  slug: string;
  sector: string;
  capability: string;
  title: string;
  summary: string;
  profile: string;
  challenge: string;
  approach: string[];
  outcome: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
};


export const caseStudies: CaseStudy[] = [
  {
    slug: 'regional-property-development',
    sector: 'Property',
    capability: 'Wholesale raise and MIS structure',
    title: 'Wholesale Capital Raise and Structure for a Regional Property Development',
    summary: 'A wholesale equity or hybrid structure for a residential subdivision where bank funding was constrained.',
    profile: 'Mid-sized Australian property developer seeking to fund a residential land subdivision and related infrastructure in a growth corridor outside a major capital city.',
    challenge: 'Traditional bank funding was constrained by lending criteria and timelines. The sponsor needed a clean wholesale equity/hybrid structure that could close quickly, attract sophisticated investors, and sit cleanly within an AFSL-compliant framework while preserving alignment between developer and capital partners.',
    approach: [
      'Designed and executed a wholesale mandate focused on a named investor book rather than broad marketing.',
      'Structured an unlisted vehicle (MIS pathway) with clear use of proceeds, target returns in the mid-to-high teens IRR range (illustrative), and trustee/custodial arrangements.',
      'Leveraged deep networks across family offices, high-net-worth and institutional wholesale investors familiar with Australian real-estate opportunities.',
      'Provided hands-on alignment work so that commercial terms, governance and exit pathways were locked in early.',
    ],
    outcome: 'In this illustrative scenario, the mandate closed with the required capital committed on schedule. Investors received a transparent structure with defined risk allocation; the developer progressed construction without the delays typical of multi-bank or retail pathways. Demonstrates Spartan\u2019s core capability in \u201cplacing private capital precisely\u201d for property developers via wholesale channels and MIS services.',
    image: propertyImg,
    imageAlt: 'Generic aerial view of graded residential lots and new roads in an early-stage land subdivision',
    imageCaption: 'Illustrative image. Generic subdivision, not a client site.',
  },
  {
    slug: 'apac-market-entry-technology',
    sector: 'Enterprise technology',
    capability: 'Market entry and growth capital',
    title: 'Asia-Pacific Market Entry and Growth Capital for a Technology Business',
    summary: 'Local commercial leadership and a wholesale growth raise sized to proven traction in the region.',
    profile: 'Established European/US technology company (enterprise software / AI-adjacent solution) seeking to enter the Australian and broader Asia-Pacific market.',
    challenge: 'The company had product-market fit in home markets but lacked local commercial leadership, customer pipeline evidence, and the capital required to hire, localise and scale go-to-market without diluting focus or over-committing from the parent balance sheet.',
    approach: [
      'Commercial partnering model: built the local go-to-market motion, identified non-competing enterprise channels, and generated early pipeline and TCV visibility.',
      'Parallel capital work: originated a wholesale growth raise sized to the proven commercial traction, structured as equity or hybrid instruments suitable for wholesale investors.',
      'Combined operator experience (market-entry leadership across telecoms, digital, fintech and property-tech) with licensed capital-raising capability so that the customer evidence became the foundation of the investor narrative.',
    ],
    outcome: 'In this illustrative scenario, a local commercial presence was established with measurable pipeline, and growth capital was secured from wholesale investors who valued the de-risked market-entry story. The dual commercial and capital approach reduced the classic \u201craise then hope for customers\u201d risk and accelerated regional traction. Illustrates the firm\u2019s integrated model for technology companies needing both customers and the capital to acquire them in APAC.',
    image: technologyImg,
    imageAlt: 'Generic empty enterprise meeting room overlooking a city skyline at dusk',
    imageCaption: 'Illustrative image. Generic office setting, no client premises shown.',
  },
  {
    slug: 'afsl-fund-structuring',
    sector: 'Funds',
    capability: 'AFSL product design and book-building',
    title: 'AFSL Product Pathway and Fund Structuring for an Unlisted Opportunity',
    summary: 'A compliant licensing pathway, product design and a real wholesale book for an unlisted vehicle.',
    profile: 'Fund manager / promoter seeking to launch or expand an unlisted investment vehicle targeting wholesale investors (e.g., sector-focused private equity, real-estate or growth strategy).',
    challenge: 'Required a compliant AFSL pathway, robust product design, trustee/custodial arrangements, and a realistic wholesale distribution book rather than a theoretical one. Prior attempts had stalled on structure, licensing clarity or investor alignment.',
    approach: [
      'Mapped the regulatory pathway under the existing AFSL (securities, MIS, derivatives authorisations) and designed the product documentation, investment mandate and operational framework.',
      'Built a targeted wholesale book with clear investor fit, governance and reporting standards.',
      'Provided ongoing advisory on capital raising, due diligence support and alignment between promoter, trustee and investors.',
    ],
    outcome: 'In this illustrative scenario, the product launched and was capitalised within the wholesale market. Investors gained a clean, licensed vehicle; the promoter obtained a scalable platform rather than a one-off raise. Highlights Spartan\u2019s strength in AFSL product design, MIS/trustee services and disciplined wholesale book-building.',
    image: fundImg,
    imageAlt: 'Generic still life of bound documents and a pen on a stone desk',
    imageCaption: 'Illustrative image. Generic documents, no actual product materials shown.',
  },
  {
    slug: 'turnaround-capital-overlay',
    sector: 'Restructuring',
    capability: 'Turnaround with capital overlay',
    title: 'Turnaround and Restructuring Support with Capital Overlay',
    summary: 'A milestone-based turnaround plan matched to equity, mezzanine or hybrid wholesale capital.',
    profile: 'Established operating business (technology-enabled services or asset-backed) facing growth constraints or balance-sheet pressure while still possessing strong underlying assets or customer relationships.',
    challenge: 'Needed both operational/commercial revitalisation and fresh wholesale capital on terms that preserved optionality for existing stakeholders.',
    approach: [
      'Combined commercial leadership experience (scaling enterprise sales motions, high-risk verticals, and regional expansion) with capital-markets structuring.',
      'Developed a realistic turnaround plan tied to measurable commercial milestones, then matched that plan to a wholesale capital solution (equity, mezzanine or hybrid).',
      'Maintained strict wholesale-only focus and clear alignment of interests.',
    ],
    outcome: 'In this illustrative scenario, operations were stabilised, growth/recapitalisation capital was secured, and the business was positioned for a subsequent value-realisation event. Shows the firm\u2019s ability to operate at the intersection of commercial execution and precise capital placement.',
    image: restructuringImg,
    imageAlt: 'Generic empty warehouse operations floor in early morning light',
    imageCaption: 'Illustrative image. Generic facility, not a client asset.',
  },
];

export function getCaseStudy(slug: string | undefined) {
  return caseStudies.find((c) => c.slug === slug);
}
