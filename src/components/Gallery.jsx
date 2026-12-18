
import { useEffect, useState } from "react";
import { siteContent } from "../data/siteContent";

const API_URL = "http://localhost:5000";

const getUploadUrl = (filePath) => {
  if (!filePath) return "";

  if (/^https?:\/\//i.test(filePath)) {
    return filePath;
  }

  if (filePath.startsWith("/")) {
    return `${API_URL}${filePath}`;
  }

  return `${API_URL}/uploads/${filePath}`;
};

export default function Gallery() {
  const { gallery } = siteContent;

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchGallery = async () => {
      try {
        const response = await fetch(`${API_URL}/galeri`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Gagal mengambil foto galeri");
        }

        const data = await response.json();

        if (isMounted) {
          setPhotos(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Gagal memuat galeri:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchGallery();

    // Perbarui galeri otomatis setiap 5 detik
    const interval = setInterval(fetchGallery, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <section className="gallery section" id="gallery">
      <div className="section-heading">
        <p className="section-label">GALERI</p>
        <h2>{gallery.title}</h2>
        <p>{gallery.subtitle}</p>
      </div>

      <div className="gallery-grid">
        {loading ? (
          <p>Memuat foto galeri...</p>
        ) : photos.length > 0 ? (
          photos.map((photo) => (
            <article className="gallery-item" key={photo.id}>
              <img
                src={getUploadUrl(photo.nama_file)}
                alt="Dokumentasi kegiatan WACANA"
                loading="lazy"
              />
              <div className="gallery-caption"></div>
            </article>
          ))
        ) : (
          <p>Belum ada foto galeri.</p>
        )}
      </div>
    </section>
  );
}
