
import { Mountain, Target, BookOpen } from "lucide-react";
import { siteContent } from "../data/siteContent";

export default function About() {
  const { about } = siteContent;

  return (
    <section className="about section" id="about">
      <div className="section-heading">
        <p className="section-label">SEDIKIT KISAH</p>
        <h2>{about.title}</h2>
        <p>{about.description}</p>
      </div>

      <div className="about-cards">
        <article className="about-card">
          <div className="about-icon">
            <Mountain size={28} />
          </div>
          <h3>Sejarah WACANA</h3>
          <p>{about.history}</p>
        </article>

        <article className="about-card">
          <div className="about-icon">
            <Target size={28} />
          </div>
          <h3>Visi</h3>
          <p>{about.vision}</p>
        </article>

        <article className="about-card">
          <div className="about-icon">
            <BookOpen size={28} />
          </div>
          <h3>Misi</h3>
          <ul>
            {about.mission.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
