
import { useState, useEffect } from "react";

import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Gallery from "./components/Gallery.jsx";
import Contact from "./components/Contact.jsx";
import Registration from "./components/Registration.jsx";

import AdminLogin from "./components/AdminLogin.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Pengumuman from "./components/Pengumuman.jsx";

const API_URL = "http://localhost:5000";

function App() {
  const [showRegistration, setShowRegistration] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const currentPath = window.location.pathname;
  const isAdminPage = currentPath.startsWith("/admin");

  useEffect(() => {
    const checkAdminSession = async () => {
      if (!isAdminPage) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          setAdmin(data.admin);
        } else {
          setAdmin(null);
        }
      } catch (error) {
        console.error("Gagal memeriksa sesi admin:", error);
        setAdmin(null);
      } finally {
        setAuthLoading(false);
      }
    };

    checkAdminSession();
  }, [isAdminPage]);

  if (currentPath === "/pengumuman") {
    return <Pengumuman />;
  }

  if (isAdminPage) {
    if (authLoading) {
      return <div>Memeriksa sesi login...</div>;
    }

    if (!admin) {
      return (
        <AdminLogin
          onLogin={(adminData) => setAdmin(adminData)}
        />
      );
    }

    return (
      <AdminDashboard
        admin={admin}
        onLogout={() => setAdmin(null)}
      />
    );
  }

  return (
    <>
      {showRegistration ? (
        <Registration onBack={() => setShowRegistration(false)} />
      ) : (
        <>
          <Navbar />
          <main>
            <Hero />
            <About />
            <Gallery />
            <Contact
              onRegisterClick={() => setShowRegistration(true)}
            />
          </main>
        </>
      )}
    </>
  );
}

export default App;
