import { useState } from "react";
import {
  UserCircle,
  CalendarDays,
  Users,
  Phone,
  ImagePlus,
  Activity,
} from "lucide-react";

export default function Registration({ onBack }) {
  const [experience, setExperience] = useState("");
  const [health, setHealth] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();

    alert("Formulir berhasil diisi! Penyimpanan data akan dihubungkan nanti.");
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
                <input
                  type="text"
                  name="nama"
                  placeholder="Masukkan nama lengkap"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Umur</label>
              <div className="input-wrapper">
                <CalendarDays />
                <input
                  type="number"
                  name="umur"
                  placeholder="Masukkan umur"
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
                  <option value="" disabled>Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Nomor Telepon</label>
              <div className="input-wrapper">
                <Phone />
                <input
                  type="tel"
                  name="telepon"
                  placeholder="Masukkan nomor telepon"
                  required
                />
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
                  <option value="" disabled>Pilih status</option>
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

          {experience === "Pernah" && (
            <div className="form-group upload-section">
              <label>Jika pernah, lampirkan foto pendakianmu</label>

              <div className="upload-box">
                <ImagePlus size={38} />

                <span>Unggah Foto Pendakian</span>

                <label htmlFor="climbing-photo" className="upload-button">
                  Pilih Foto Pendakian
                </label>

                <input
                  type="file"
                  id="climbing-photo"
                  name="fotoPendakian"
                  accept="image/*"
                  hidden
                  required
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

          {experience === "Belum Pernah" && (
            <div className="form-group upload-section">
              <label>
                Jika belum pernah mendaki, apakah memiliki pengalaman
                camping atau kegiatan alam lainnya? Jika ada, lampirkan foto.
              </label>

              <div className="upload-box">
                <ImagePlus size={38} />

                <span>Unggah Foto Kegiatan Alam</span>

                <label htmlFor="activity-photo" className="upload-button">
                  Pilih Foto Kegiatan
                </label>

                <input
                  type="file"
                  id="activity-photo"
                  name="fotoKegiatan"
                  accept="image/*"
                  hidden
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
                name="keteranganPenyakit"
                placeholder="Tuliskan keterangan riwayat penyakit"
                required
              />
            </div>
          )}

          <button type="submit" className="submit-registration">
            KIRIM PENDAFTARAN
          </button>

        </form>
      </div>
    </section>
  );
}