
import { useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Gallery from "./components/Gallery.jsx";
import Contact from "./components/Contact.jsx";
import Registration from "./components/Registration.jsx";

import AdminLogin from "./components/AdminLogin.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Pengumuman from "./components/Pengumuman.jsx";

function App() {
  const [showRegistration, setShowRegistration] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);

  const currentPath = window.location.pathname;

  if (currentPath === "/pengumuman") {
    return <Pengumuman />;
  }

  const isAdminPage = currentPath.startsWith("/admin");

  if (isAdminPage) {
    if (!adminLoggedIn) {
      return (
        <AdminLogin
          onLogin={() => setAdminLoggedIn(true)}
        />
      );
    }

    return (
      <AdminDashboard
        onLogout={() => setAdminLoggedIn(false)}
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
