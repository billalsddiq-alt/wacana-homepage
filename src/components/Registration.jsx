
import { useState } from "react";
import {
  UserCircle,
  CalendarDays,
  Users,
  Phone,
  ImagePlus,
  Activity,
} from "lucide-react";
import Swal from "sweetalert2";

const API_URL = "http://localhost:5000";

export default function Registration({ onBack }) {
  const [experience, setExperience] = useState("");
  const [health, setHealth] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    formData.set("jenis_kelamin", gender);
    formData.set("status", status);
    formData.set("pengalaman_mendaki", experience);
    formData.set("riwayat_penyakit", health);

    formData.set(
      "keterangan_penyakit",
      health === "Ada"
        ? formData.get("keterangan_penyakit") || ""
        : ""
    );

    try {
      const response = await fetch(`${API_URL}/pendaftaran`, {
        method: "POST",
        body: formData,
      });

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Server tidak memberikan respons JSON. Periksa backend."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Pendaftaran gagal dikirim."
        );
      }

      form.reset();

      setExperience("");
      setHealth("");
      setGender("");
      setStatus("");
      setSelectedPhoto(null);

      await Swal.fire({
        icon: "success",
        title: "Pendaftaran Berhasil!",
        text: "Terima kasih telah mendaftar sebagai calon anggota WACANA Adventure.",
        confirmButtonText: "Oke, Mengerti",
        confirmButtonColor: "#315b3b",
        background: "#f5f3e9",
        color: "#243b2b",
        allowOutsideClick: false,
      });

    } catch (error) {
      console.error("Gagal mengirim pendaftaran:", error);

      await Swal.fire({
        icon: "error",
        title: "Pendaftaran Gagal!",
        text: error.message,
        confirmButtonText: "Coba Lagi",
        confirmButtonColor: "#315b3b",
        background: "#f5f3e9",
        color: "#243b2b",
      });

    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="registration" id="pendaftaran">
      <div className="registration-container">

        <button
          type="button"
          className="registration-back"
          onClick={onBack}
        >
          ← Kembali
        </button>

        <h1>FORMULIR PENDAFTARAN ANGGOTA</h1>

        <div className="registration-logo">
          <img src="/images/logo.png" alt="Logo WACANA" />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">

            <div className="form-group full-width">
              <label>Nama Lengkap</label>
              <div className="input-wrapper">
                <UserCircle />
                <input type="text" name="nama" required />
              </div>
            </div>

            <div className="form-group">
              <label>Umur</label>
              <div className="input-wrapper">
                <CalendarDays />
                <input
                  type="number"
                  name="umur"
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Jenis Kelamin</label>
              <div className="input-wrapper">
                <Users />
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  required
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Nomor Telepon</label>
              <div className="input-wrapper">
                <Phone />
                <input type="tel" name="no_telepon" required />
              </div>
            </div>

            <div className="form-group">
              <label>Status</label>
              <div className="input-wrapper">
                <Activity />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  required
                >
                  <option value="">Pilih status</option>
                  <option value="Mahasiswa">Mahasiswa</option>
                  <option value="Pelajar">Pelajar</option>
                  <option value="Bekerja">Bekerja</option>
                  <option value="Belum Bekerja">Belum Bekerja</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

          </div>

          <div className="form-group form-section">
            <label>Pengalaman Mendaki</label>

            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="experience"
                  value="Pernah"
                  checked={experience === "Pernah"}
                  onChange={(e) => {
                    setExperience(e.target.value);
                    setSelectedPhoto(null);
                  }}
                  required
                />
                Pernah
              </label>

              <label>
                <input
                  type="radio"
                  name="experience"
                  value="Belum Pernah"
                  checked={experience === "Belum Pernah"}
                  onChange={(e) => {
                    setExperience(e.target.value);
                    setSelectedPhoto(null);
                  }}
                />
                Belum Pernah
              </label>
            </div>
          </div>

          {experience && (
            <div className="form-group upload-section">
              <label>
                {experience === "Pernah"
                  ? "Lampirkan foto pendakian"
                  : "Lampirkan foto kegiatan alam (opsional)"}
              </label>

              <div className="upload-box">
                <ImagePlus size={38} />
                <span>Unggah Foto Kegiatan</span>

                <label
                  htmlFor="activity-photo"
                  className="upload-button"
                >
                  Pilih Foto
                </label>

                <input
                  type="file"
                  id="activity-photo"
                  name="foto_kegiatan"
                  accept="image/*"
                  hidden
                  required={experience === "Pernah"}
                  onChange={(e) =>
                    setSelectedPhoto(e.target.files[0] || null)
                  }
                />

                <p className="file-name">
                  {selectedPhoto
                    ? selectedPhoto.name
                    : "Belum ada foto yang dipilih"}
                </p>
              </div>
            </div>
          )}

          <div className="form-group form-section">
            <label>Riwayat Penyakit</label>

            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="health"
                  value="Ada"
                  checked={health === "Ada"}
                  onChange={(e) => setHealth(e.target.value)}
                  required
                />
                Ada
              </label>

              <label>
                <input
                  type="radio"
                  name="health"
                  value="Tidak Ada"
                  checked={health === "Tidak Ada"}
                  onChange={(e) => setHealth(e.target.value)}
                />
                Tidak Ada
              </label>
            </div>
          </div>

          {health === "Ada" && (
            <div className="form-group form-section">
              <label>Jika ada, sebutkan:</label>
              <input
                className="health-input"
                type="text"
                name="keterangan_penyakit"
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="submit-registration"
            disabled={loading}
          >
            {loading ? "MENGIRIM..." : "KIRIM PENDAFTARAN"}
          </button>

        </form>
      </div>
    </section>
  );
}
