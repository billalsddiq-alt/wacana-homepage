
import { useState } from "react";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import "./AdminLogin.css";

const API_URL = "http://localhost:5000";

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      Swal.fire({
        icon: "warning",
        title: "Data Belum Lengkap!",
        text: "Username dan password harus diisi.",
        confirmButtonText: "Mengerti",
        confirmButtonColor: "#1b3827",
      });
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Swal.fire({
          icon: "error",
          title: "Login Gagal!",
          text: data.message || "Username atau password salah.",
          confirmButtonText: "Coba Lagi",
          confirmButtonColor: "#1b3827",
        });
        return;
      }

      await Swal.fire({
        icon: "success",
        title: "Login Berhasil!",
        text: "Selamat datang di Dashboard WACANA Adventure.",
        timer: 1500,
        showConfirmButton: false,
      });

      onLogin(data.admin);
    } catch (error) {
      console.error("Gagal login:", error);

      Swal.fire({
        icon: "error",
        title: "Koneksi Gagal!",
        text: "Tidak dapat terhubung ke server. Pastikan backend berjalan.",
        confirmButtonText: "Mengerti",
        confirmButtonColor: "#1b3827",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-card">
        <div className="admin-login-logo">
          <img
            src="/images/logo-wacana.png"
            alt="Logo WACANA Adventure"
          />
        </div>

        <p className="admin-login-label">WACANA ADVENTURE</p>
        <h1>login Admin</h1>
        <p className="admin-login-description">
          Silahkan masuk untuk mengelola website WACANA Adventure.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="admin-input-group">
            <label>Username</label>
            <div className="admin-input-wrapper">
              <User size={19} />
              <input
                type="text"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
          </div>

          <div className="admin-input-group">
            <label>Password</label>
            <div className="admin-input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              <button
                type="button"
                className="admin-eye-button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading}
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <p className="admin-login-footer">
          © 2026 WACANA Adventure
        </p>
      </div>
    </div>
  );
}
