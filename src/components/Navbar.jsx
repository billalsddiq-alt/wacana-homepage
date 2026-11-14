
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { siteContent } from "../data/siteContent";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <a href="#home" className="navbar-brand">
        <img src="/images/logo.png" alt="Logo WACANA" />

        <div className="brand-text">
          <strong>{siteContent.brand}</strong>
          <span>ADVENTURE</span>
        </div>
      </a>

      <button
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={menuOpen ? "nav-links active" : "nav-links"}>
        {siteContent.navigation.map((item) => (
          <a
            key={item.label}
            href={item.href}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
