
import { Mail, Music2, ArrowUp } from "lucide-react";
import { siteContent } from "../data/siteContent";

export default function Contact({ onRegisterClick }) {
  const { contact } = siteContent;

  return (
    <>
      <section className="contact section" id="contact">
        <div className="contact-content">
          <p className="section-label">HUBUNGI KAMI</p>

          <h2>SIAP UNTUK PETUALANGAN BERIKUTNYA?</h2>

          <p>
            Mari bergabung dan menjadi bagian dari perjalanan WACANA
            dalam mengenal serta menjaga alam.
          </p>

          <div className="contact-links">
            <a href={contact.instagram} target="_blank" rel="noreferrer">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="18" cy="6" r="1" fill="currentColor" />
              </svg>
              Instagram
            </a>

            <a href={contact.tiktok} target="_blank" rel="noreferrer">
              <Music2 size={20} />
              TikTok
            </a>

            <a href={contact.email}>
              <Mail size={20} />
              Email
            </a>
          </div>

          <div className="contact-register">
            <p>AYO BERGABUNG BERSAMA WACANA!</p>

            <button
              type="button"
              className="register-button"
              onClick={onRegisterClick}
            >
              DAFTAR SEKARANG
            </button>
          </div>
        </div>
      </section>

      <footer className="footer">
        <a href="#home" className="footer-brand">
          {siteContent.brand}
        </a>

        <p>
          © {new Date().getFullYear()} WACANA Adventure.
          Hak cipta dilindungi.
        </p>

        <a href="#home" className="back-to-top" aria-label="Kembali ke atas">
          <ArrowUp size={20} />
        </a>
      </footer>
    </>
  );
}
