
import { useState } from "react";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import "./AdminLogin.css";

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!username || !password) {
      alert("Username dan password harus diisi!");
      return;
    }

    onLogin();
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

          <button type="submit" className="admin-login-button">
            Login
          </button>
        </form>

        <p className="admin-login-footer">
          © 2026 WACANA Adventure
        </p>
      </div>
    </div>
  );
}
