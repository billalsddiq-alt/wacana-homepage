
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Megaphone,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Mountain,
} from "lucide-react";
import "./Pengumuman.css";

const API_URL = "http://localhost:5000";

export default function Pengumuman() {
  const [pengumuman, setPengumuman] = useState([]);
  const [kegiatan, setKegiatan] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingKegiatan, setLoadingKegiatan] = useState(true);

  const [showChecker, setShowChecker] = useState(false);
  const [nama, setNama] = useState("");
  const [noTelepon, setNoTelepon] = useState("");

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [hasil, setHasil] = useState(null);

  // Mengambil data pengumuman
  useEffect(() => {
    fetch(`${API_URL}/pengumuman`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Gagal mengambil pengumuman");
        }
        return response.json();
      })
      .then((data) => setPengumuman(data))
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  // Mengambil data kegiatan
  useEffect(() => {
    fetch(`${API_URL}/kegiatan`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Gagal mengambil data kegiatan");
        }
        return response.json();
      })
      .then((data) => setKegiatan(data))
      .catch((error) => console.error(error))
      .finally(() => setLoadingKegiatan(false));
  }, []);

  // Format tanggal
  const formatTanggal = (tanggal) => {
    if (!tanggal) return "Tanggal belum tersedia";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Status kegiatan
  const getStatusKegiatan = (status) => {
    switch (status) {
      case "akan_datang":
        return {
          label: "Akan Datang",
          className: "kegiatan-status-akan-datang",
        };

      case "berlangsung":
        return {
          label: "Sedang Berlangsung",
          className: "kegiatan-status-berlangsung",
        };

      case "selesai":
        return {
          label: "Selesai",
          className: "kegiatan-status-selesai",
        };

      case "dibatalkan":
        return {
          label: "Dibatalkan",
          className: "kegiatan-status-dibatalkan",
        };

      default:
        return {
          label: status || "Belum ditentukan",
          className: "kegiatan-status-akan-datang",
        };
    }
  };

  // Cek hasil seleksi
  const handleCekStatus = async (e) => {
    e.preventDefault();

    setChecking(true);
    setError("");
    setHasil(null);

    try {
      const response = await fetch(`${API_URL}/cek-status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nama,
          no_telepon: noTelepon,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengecek hasil seleksi.");
      }

      setHasil(data.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setChecking(false);
    }
  };

  // Kembali ke halaman pengumuman
  const handleKembali = () => {
    setShowChecker(false);
    setNama("");
    setNoTelepon("");
    setError("");
    setHasil(null);
  };

  // Status hasil seleksi
  const getStatusInfo = (status) => {
    switch (status) {
      case "diterima":
        return {
          label: "DITERIMA",
          description:
            "Selamat! Kamu dinyatakan lolos seleksi calon anggota WACANA Adventure.",
          icon: CheckCircle2,
          className: "status-diterima",
        };

      case "ditolak":
        return {
          label: "DITOLAK",
          description:
            "Terima kasih telah mengikuti proses seleksi WACANA Adventure. Tetap semangat dan jangan berkecil hati.",
          icon: XCircle,
          className: "status-ditolak",
        };

      default:
        return {
          label: "MENUNGGU",
          description:
            "Hasil seleksimu masih dalam proses. Silakan periksa kembali nanti.",
          icon: Clock,
          className: "status-menunggu",
        };
    }
  };

  const adaPengumumanSeleksi = pengumuman.some(
    (item) => item.kategori === "seleksi"
  );

  return (
    <section className="pengumuman-page">
      <div className="pengumuman-container">
        <a href="/" className="pengumuman-back">
          <ArrowLeft size={18} />
          Kembali ke Beranda
        </a>

        <div className="pengumuman-heading">
          <Megaphone size={34} />
          <h1>Pengumuman WACANA</h1>
          <p>
            Informasi terbaru seputar pendaftaran, seleksi,
            kegiatan, dan informasi WACANA Adventure.
          </p>
        </div>

        {/* INFORMASI KEGIATAN UKM */}
        <div className="kegiatan-pengumuman-section">
          <div className="kegiatan-pengumuman-heading">
            <Mountain size={27} />
            <h2>Informasi Kegiatan UKM</h2>
            <p>
              Temukan informasi kegiatan terbaru dari WACANA Adventure.
            </p>
          </div>

          {loadingKegiatan ? (
            <p className="pengumuman-empty">
              Memuat informasi kegiatan...
            </p>
          ) : kegiatan.length === 0 ? (
            <p className="pengumuman-empty">
              Belum ada kegiatan yang tersedia.
            </p>
          ) : (
            <div className="kegiatan-pengumuman-list">
              {kegiatan.map((item) => {
                const statusInfo = getStatusKegiatan(item.status);

                const fotoUrl = item.foto_kegiatan
                  ? item.foto_kegiatan.startsWith("http")
                    ? item.foto_kegiatan
                    : `${API_URL}${
                        item.foto_kegiatan.startsWith("/")
                          ? item.foto_kegiatan
                          : `/${item.foto_kegiatan}`
                      }`
                  : null;

                return (
                  <article
                    className="kegiatan-pengumuman-card"
                    key={item.id}
                  >
                    {fotoUrl ? (
                      <img
                        src={fotoUrl}
                        alt={item.nama_kegiatan}
                        className="kegiatan-pengumuman-image"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="kegiatan-pengumuman-no-image">
                        <Mountain size={45} />
                        <span>WACANA Adventure</span>
                      </div>
                    )}

                    <div className="kegiatan-pengumuman-content">
                      <span
                        className={`kegiatan-pengumuman-status ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>

                      <h3>{item.nama_kegiatan}</h3>

                      <div className="kegiatan-pengumuman-info">
                        <span>
                          <CalendarDays size={16} />
                          {formatTanggal(item.tanggal_kegiatan)}
                        </span>

                        <span>
                          <MapPin size={16} />
                          {item.lokasi || "Lokasi belum tersedia"}
                        </span>
                      </div>

                      {item.deskripsi && (
                        <p className="kegiatan-pengumuman-description">
                          {item.deskripsi}
                        </p>
                      )}

                      {item.status === "dibatalkan" &&
                        item.alasan_pembatalan && (
                          <div className="kegiatan-pengumuman-reason">
                            <strong>Alasan pembatalan:</strong>
                            <p>{item.alasan_pembatalan}</p>
                          </div>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* PENGUMUMAN UMUM */}
        <div className="pengumuman-list-section">
          <div className="pengumuman-subheading">
            <Megaphone size={25} />
            <h2>Pengumuman Terbaru</h2>
          </div>

          {loading ? (
            <p className="pengumuman-empty">
              Memuat pengumuman...
            </p>
          ) : pengumuman.length === 0 ? (
            <p className="pengumuman-empty">
              Belum ada pengumuman yang diterbitkan.
            </p>
          ) : (
            <div className="pengumuman-list">
              {pengumuman.map((item) => (
                <article className="pengumuman-card" key={item.id}>
                  <span className="pengumuman-category">
                    {item.kategori}
                  </span>

                  <h2>{item.judul}</h2>
                  <p>{item.isi_pengumuman}</p>

                  <div className="pengumuman-date">
                    <CalendarDays size={16} />
                    {formatTanggal(item.tanggal_terbit)}
                  </div>

                  {item.kategori === "seleksi" && (
                    <button
                      type="button"
                      className="btn-cek-seleksi"
                      onClick={() => {
                        setShowChecker(true);
                        setError("");
                        setHasil(null);
                      }}
                    >
                      <Search size={18} />
                      Lihat Hasil Seleksi
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* POP-UP CEK HASIL SELEKSI */}
        {showChecker && adaPengumumanSeleksi && (
          <div className="cek-seleksi-wrapper">
            <div className="cek-seleksi-card">
              <button
                type="button"
                className="pengumuman-back"
                onClick={handleKembali}
              >
                <ArrowLeft size={18} />
                Kembali ke Pengumuman
              </button>

               <div className="cek-seleksi-heading">
                <Search size={30} />
                <h2>Cek Hasil Seleksi</h2>
                <p>
                  {hasil
                  ? "Berikut informasi hasil seleksi"
                  : "Masukkan nama lengkap dan nomor handphone yang digunakan saat pendaftaran."}
                </p>
              </div>                              
{/* FORM BERUBAH MENJADI HASIL DI POP-UP YANG SAMA */}
{hasil ? (
  (() => {
    const statusInfo = getStatusInfo(
      hasil.status_seleksi
    );
    const StatusIcon = statusInfo.icon;

    return (
      <div
        className={`hasil-seleksi-result ${statusInfo.className}`}
      >
        <StatusIcon size={48} />
        <h3>{statusInfo.label}</h3>
        <p className="hasil-seleksi-nama">
          {hasil.nama}
        </p>
        <p>{statusInfo.description}</p>
      </div>
    );
  })()
) : (
  <form onSubmit={handleCekStatus}>
    <div className="cek-seleksi-field">
      <label htmlFor="nama-pendaftar">
        Nama Lengkap
      </label>
      <input
        id="nama-pendaftar"
        type="text"
        placeholder="Masukkan nama lengkap"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        required
      />
    </div>

    <div className="cek-seleksi-field">
      <label htmlFor="nomor-hp">
        Nomor Handphone
      </label>
      <input
        id="nomor-hp"
        type="tel"
        placeholder="Contoh: 081234567890"
        value={noTelepon}
        onChange={(e) => setNoTelepon(e.target.value)}
        required
      />
    </div>

    {error && (
      <div className="cek-seleksi-error">
        {error}
      </div>
    )}

    <button
      type="submit"
      className="btn-cek-seleksi"
      disabled={checking}
    >
      <Search size={18} />
      {checking
        ? "Memeriksa..."
        : "Periksa Hasil Seleksi"}
    </button>
  </form>
)}
</div>
</div>
)}
</div>
</section>
);
}
