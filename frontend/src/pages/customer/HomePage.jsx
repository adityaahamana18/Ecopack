import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  Boxes,
  CupSoda,
  Leaf,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const categories = [
  {
    name: 'Meal & takeaway boxes',
    detail: 'For meals, sides, and on-the-go orders',
    icon: Boxes,
    tone: 'sage',
  },
  {
    name: 'Cups & containers',
    detail: 'Formats for drinks, soups, and portions',
    icon: CupSoda,
    tone: 'sand',
  },
  {
    name: 'Paper bags',
    detail: 'Carry options for counter and delivery',
    icon: ShoppingBag,
    tone: 'clay',
  },
  {
    name: 'Wraps & sheets',
    detail: 'Simple formats for bakery and takeaway',
    icon: PackageCheck,
    tone: 'mint',
  },
];

const featuredProducts = [
  {
    name: 'Kraft Meal Box — Medium',
    category: 'FOOD BOXES',
    detail: 'Approx. 700 ml · coating specification unverified',
    price: '₹6.50',
    minimum: 'MOQ 100',
    icon: Boxes,
    tone: 'featured-sage',
  },
  {
    name: 'Paper Soup Cup — 350 ml',
    category: 'CUPS & CONTAINERS',
    detail: 'Lining and leak performance unverified',
    price: '₹5.75',
    minimum: 'MOQ 100',
    icon: CupSoda,
    tone: 'featured-sand',
  },
  {
    name: 'Paper Wrap Sheet',
    category: 'WRAPPING PAPER',
    detail: 'Grease resistance must be physically tested',
    price: '₹1.40',
    minimum: 'MOQ 500',
    icon: PackageCheck,
    tone: 'featured-mint',
  },
];

const principles = [
  {
    icon: Store,
    title: 'A sourcing partner, not a factory',
    text: 'EcoPack connects food businesses with paper-based packaging sourced from existing manufacturers.',
  },
  {
    icon: Utensils,
    title: 'Made for real menus',
    text: 'Choose by the food you serve, your order volume, and the practical needs of your business.',
  },
  {
    icon: BadgeCheck,
    title: 'Clear about what is verified',
    text: 'Supplier specifications and food-contact suitability need to be confirmed before a product is treated as ready to use.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Share what you serve',
    text: 'Start with your menu, business type, expected volume, and budget.',
  },
  {
    number: '02',
    title: 'Compare suitable formats',
    text: 'Review available options and check the specifications that matter for your food.',
  },
  {
    number: '03',
    title: 'Request a bulk quote',
    text: 'Confirm supplier details and commercial terms before placing an order.',
  },
];

function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> Packaging for India's food businesses</div>
            <h1>Better packaging.<br /><span>Built around your</span><br />business.</h1>
            <p className="hero-description">
              Discover paper-based packaging options for your menu, order size, and budget — with sourcing clarity at every step.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to="/products">
                Browse packaging <ArrowRight size={18} />
              </Link>
              <Link className="button button-soft button-large" to="/assistant">
                <Sparkles size={17} /> Try AI assistant
              </Link>
            </div>
            <div className="hero-footnote">
              <span className="hero-footnote-mark"><Leaf size={14} /></span>
              <span>We source from manufacturers — we don’t manufacture packaging.</span>
            </div>
          </div>

          <div className="hero-visual">
            <img
              src="/illustrations/hero-packaging.svg"
              alt="Illustration of paper takeaway boxes and a paper cup"
              className="hero-illustration"
            />
            <div className="visual-label visual-label-top">
              <span className="visual-label-icon"><Sprout size={16} /></span>
              <span><strong>Thoughtful sourcing</strong><small>Paper-based formats</small></span>
            </div>
            <div className="visual-label visual-label-bottom">
              <span className="visual-label-check"><BadgeCheck size={17} /></span>
              <span><strong>Made for food businesses</strong><small>From cafes to cloud kitchens</small></span>
            </div>
            <span className="visual-index">01 <i /> 03</span>
          </div>
        </div>
        <div className="hero-bottom-line">
          <div className="container hero-bottom-inner">
            <span>Packaging that works as hard as your kitchen.</span>
            <a href="#categories">Explore formats <ArrowDownRight size={15} /></a>
          </div>
        </div>
      </section>

      <section className="category-section section-pad" id="categories">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> Explore packaging</div>
              <h2>Everyday formats,<br /><span>thoughtfully sourced.</span></h2>
            </div>
            <div className="section-heading-aside">
              <p>Start with the format your business needs. Product specifications and availability will be confirmed with suppliers.</p>
              <Link className="text-link" to="/products">View catalogue <ArrowRight size={16} /></Link>
            </div>
          </div>

          <div className="category-grid">
            {categories.map(({ name, detail, icon: Icon, tone }, index) => (
              <Link className="category-card" to="/products" key={name}>
                <div className={`category-art ${tone}`}>
                  <Icon size={34} strokeWidth={1.45} />
                  <span className="category-number">0{index + 1}</span>
                </div>
                <div className="category-info">
                  <div>
                    <h3>{name}</h3>
                    <p>{detail}</p>
                  </div>
                  <span className="category-arrow"><ArrowRight size={16} /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="featured-section section-pad">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> A first look</div>
              <h2>Packaging to start<br /><span>the conversation.</span></h2>
            </div>
            <div className="section-heading-aside">
              <p>These sample listings help illustrate the EcoPack catalogue. Every detail is pending supplier verification.</p>
              <Link className="text-link" to="/products">Browse all formats <ArrowRight size={16} /></Link>
            </div>
          </div>

          <div className="featured-grid">
            {featuredProducts.map(({ name, category, detail, price, minimum, icon: Icon, tone }) => (
              <Link className="featured-card" to="/products" key={name}>
                <div className={`featured-visual ${tone}`}>
                  <span className="featured-demo-badge">Demo listing</span>
                  <Icon size={49} strokeWidth={1.2} />
                  <span className="featured-orbit" />
                </div>
                <div className="featured-content">
                  <span className="featured-category">{category}</span>
                  <h3>{name}</h3>
                  <p>{detail}</p>
                  <div className="featured-meta">
                    <span><strong>{price}</strong> <i>illustrative / unit</i></span>
                    <span>{minimum}</span>
                  </div>
                  <span className="featured-cta">View demo listing <ArrowRight size={14} /></span>
                </div>
              </Link>
            ))}
          </div>
          <p className="featured-disclaimer">
            Sample prices, minimums, availability, and material details are illustrative only; confirm current supplier terms before ordering.
          </p>
        </div>
      </section>

      <section className="approach-section section-pad" id="our-approach">
        <div className="container approach-layout">
          <div className="approach-intro">
            <div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> The EcoPack approach</div>
            <h2>More than a box.<br /><span>A better way to source.</span></h2>
            <p>Packaging choices should fit the food, the operation, and the numbers. EcoPack brings those decisions into one considered buying experience.</p>
            <Link className="button button-light" to="/products">
              See how sourcing works <ArrowRight size={16} />
            </Link>
            <div className="approach-stamp"><Leaf size={20} /><span>Source<br />with care</span></div>
          </div>

          <div className="principle-list">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <article className="principle-item" key={title}>
                <div className="principle-topline">
                  <span className="principle-icon"><Icon size={19} strokeWidth={1.7} /></span>
                  <span className="principle-number">0{index + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section section-pad" id="how-it-works">
        <div className="container">
          <div className="section-heading how-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> A simpler way to buy</div>
              <h2>From first question<br /><span>to confident order.</span></h2>
            </div>
            <p>Bulk packaging should feel straightforward. Here’s the path EcoPack is building for food businesses.</p>
          </div>
          <div className="steps-grid">
            {steps.map((step, index) => (
              <article className="step-card" key={step.number}>
                <div className="step-top">
                  <span>{step.number}</span>
                  {index < steps.length - 1 && <div className="step-connector" />}
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="assistant-promo">
        <div className="container assistant-promo-inner">
          <div className="assistant-art">
            <div className="assistant-art-circle"><Sparkles size={27} /></div>
            <span className="assistant-art-dot dot-one" />
            <span className="assistant-art-dot dot-two" />
            <span className="assistant-art-orbit" />
          </div>
          <div className="assistant-promo-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> A smarter starting point</div>
            <h2>Not sure what fits<br />your menu?</h2>
            <p>Compare your food and order needs with active catalogue products. Recommendations use listed product information, with supplier verification clearly called out.</p>
            <Link className="button button-primary" to="/assistant">
              Meet the AI assistant <ArrowRight size={17} />
            </Link>
          </div>
          <div className="assistant-disclaimer">
            <span className="disclaimer-icon"><BadgeCheck size={18} /></span>
            <p>Supplier documentation and physical testing remain essential for food-contact suitability.</p>
          </div>
        </div>
      </section>

      <section className="sourcing-section section-pad">
        <div className="container sourcing-grid">
          <div className="sourcing-mark"><Leaf size={27} /><span>Materials<br />matter.</span></div>
          <div className="sourcing-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> Sustainability, without shortcuts</div>
            <h2>Paper-based choices.<br /><span>Honest information.</span></h2>
            <p>There is no one-size-fits-all material. We focus on sourcing paper-based formats and making the details visible — including what still needs supplier confirmation.</p>
          </div>
          <div className="sourcing-points">
            <div><span>01</span><p>Ask what material and coating are actually specified.</p></div>
            <div><span>02</span><p>Check grease, moisture, and heat performance for your menu.</p></div>
            <div><span>03</span><p>Request food-contact documents and test samples before use.</p></div>
          </div>
        </div>
      </section>

      <section className="closing-section">
        <div className="container closing-card">
          <div className="closing-pattern" aria-hidden="true"><span /><span /><span /></div>
          <div className="closing-copy">
            <div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> Your next order starts here</div>
            <h2>Let’s find the right<br />fit for your business.</h2>
            <p>Explore paper-based packaging formats and get ready to source with more clarity.</p>
            <div className="closing-actions">
              <Link className="button button-light" to="/products">Browse packaging <ArrowRight size={17} /></Link>
              <Link className="closing-text-link" to="/register">Create a business account <ArrowRight size={15} /></Link>
            </div>
          </div>
          <div className="closing-illustration"><ShoppingBag size={94} strokeWidth={0.85} /><span><Leaf size={22} /></span></div>
        </div>
      </section>
    </>
  );
}

export default HomePage;
