
import { siteContent } from "../data/siteContent";

export default function Gallery() {
  const { gallery } = siteContent;

  return (
    <section className="gallery section" id="gallery">
      <div className="section-heading">
        <p className="section-label">GALERI</p>
        <h2>{gallery.title}</h2>
        <p>{gallery.subtitle}</p>
      </div>

      <div className="gallery-grid">
        {gallery.images.map((image) => (
         <article className="gallery-item" key={image.src}>
  <img src={image.src} alt={image.alt} loading="lazy" />

  <div className="gallery-caption"></div>
</article>
        ))}
      </div>
    </section>
  );
}
