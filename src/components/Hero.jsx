
import { ArrowRight } from "lucide-react";
import { siteContent } from "../data/siteContent";

export default function Hero() {
  const { hero } = siteContent;

  return (
    <section className="hero" id="home">
      <div className="hero-overlay"></div>

      <div className="hero-content">
        <p className="hero-label">WADAH PECINTA ALAM</p>

        <h1>{hero.title}</h1>

        <p className="hero-description">{hero.subtitle}</p>

        <div className="hero-buttons">
          <a href="#gallery" className="btn btn-primary">
            {hero.primaryButton}
            <ArrowRight size={18} />
          </a>

          <a href="#about" className="btn btn-outline">
            {hero.secondaryButton}
          </a>
        </div>
      </div>

      <div className="hero-bottom">
        <span>EXPLORE • DISCOVER • PRESERVE</span>
      </div>
    </section>
  );
}
