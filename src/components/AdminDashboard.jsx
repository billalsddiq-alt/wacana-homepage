import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  CalendarDays,
  Megaphone,
  Images,
  Settings,
  LogOut,
  Mountain,
  Plus,
  Search,
  Trash2,
  Pencil,
  Upload,
  Eye,
  Clock,
  Save,
  X,
} from "lucide-react";

import "./AdminDashboard.css";

const API_URL = "http://localhost:5000";

const emptyEventForm = {
  nama_kegiatan: "",
  tanggal_kegiatan: "",
  lokasi: "",
  deskripsi: "",
  status: "akan_datang",
  alasan_pembatalan: "",
  foto_kegiatan: null,
};

const emptyAnnouncementForm = {
  judul: "",
  isi_pengumuman: "",
  kategori: "informasi",
  status: "draft",
};

export default function AdminDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const [applicants, setApplicants] = useState([]);
  const [applicantLoading, setApplicantLoading] = useState(false);
  const [applicantMessage, setApplicantMessage] = useState("");

  const [events, setEvents] = useState([]);
  const [eventLoading, setEventLoading] = useState(false);
  const [eventMessage, setEventMessage] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);

  const [announcements, setAnnouncements] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [search, setSearch] = useState("");

  const [eventForm, setEventForm] = useState({ ...emptyEventForm });

  const [announcementForm, setAnnouncementForm] = useState(
    emptyAnnouncementForm
  );

  const [editingEvent, setEditingEvent] = useState(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);

  const [showEventForm, setShowEventForm] = useState(false);
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);

  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  const menus = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Data Pendaftar", icon: Users },
    { name: "Unggah Berkas", icon: FileText },
    { name: "Kelola Kegiatan UKM", icon: CalendarDays },
    { name: "Pengumuman", icon: Megaphone },
    { name: "Kelola Galeri", icon: Images },
    { name: "Pengaturan", icon: Settings },
  ];

  // Mengambil data pendaftar dari database
  const fetchApplicants = async () => {
    setApplicantLoading(true);

    try {
      const response = await fetch(`${API_URL}/pendaftaran`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data pendaftar");
      }

      const data = await response.json();

      setApplicants(data);
      setApplicantMessage("");
    } catch (error) {
      console.error("Gagal mengambil pendaftar:", error);

      setApplicantMessage(
        "Gagal mengambil data pendaftar. Pastikan backend berjalan."
      );
    } finally {
      setApplicantLoading(false);
    }
  };

  // Mengubah status seleksi dan menyimpannya ke database
  const changeStatus = async (id, status) => {
    try {
      const response = await fetch(
        `${API_URL}/pendaftaran/${id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status_seleksi: status,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengubah status");
      }

      await fetchApplicants();
    } catch (error) {
      console.error("Gagal mengubah status:", error);
      alert(error.message);
    }
  };

  // Menghapus data pendaftar dari database
  const deleteApplicant = async (id, nama) => {
    const yakin = window.confirm(
      `Yakin ingin menghapus data pendaftar ${nama}? Data yang dihapus tidak dapat dikembalikan.`
    );

    if (!yakin) return;

    try {
      const response = await fetch(
        `${API_URL}/pendaftaran/${id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus data pendaftar");
      }

      await fetchApplicants();

      alert("Data pendaftar berhasil dihapus!");
    } catch (error) {
      console.error("Gagal menghapus pendaftar:", error);
      alert(error.message);
    }
  };

  // Mengunggah foto galeri sementara
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);

    const uploaded = files
      .filter((file) => file.type.startsWith("image/"))
      .map((file) => ({
        id: `${Date.now()}-${Math.random()}`,
        name: file.name,
        url: URL.createObjectURL(file),
      }));

    setPhotos((prev) => [...prev, ...uploaded]);
    e.target.value = "";
  };

  // Menghapus foto galeri
  const deletePhoto = (id) => {
    setPhotos((prev) => {
      const selected = prev.find((photo) => photo.id === id);

      if (selected) {
        URL.revokeObjectURL(selected.url);
      }

      return prev.filter((photo) => photo.id !== id);
    });
  };

  // Mengambil data kegiatan dari PostgreSQL
  const fetchEvents = async () => {
    setEventLoading(true);

    try {
      const response = await fetch(`${API_URL}/kegiatan`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data kegiatan");
      }

      setEvents(Array.isArray(result) ? result : []);
      setEventMessage("");
    } catch (error) {
      console.error("Gagal mengambil kegiatan:", error);

      setEventMessage(
        "Gagal mengambil data kegiatan. Pastikan backend berjalan."
      );
    } finally {
      setEventLoading(false);
    }
  };

  // Menyimpan kegiatan baru atau perubahan kegiatan
  const saveEvent = async (e) => {
    e.preventDefault();

    setEventMessage("");
    setSavingEvent(true);

    try {
      const formData = new FormData();

      formData.append("nama_kegiatan", eventForm.nama_kegiatan);
      formData.append("tanggal_kegiatan", eventForm.tanggal_kegiatan);
      formData.append("lokasi", eventForm.lokasi);
      formData.append("deskripsi", eventForm.deskripsi);
      formData.append("status", eventForm.status);
      formData.append(
        "alasan_pembatalan",
        eventForm.alasan_pembatalan || ""
      );

      if (eventForm.foto_kegiatan) {
        formData.append("foto_kegiatan", eventForm.foto_kegiatan);
      }

      const isEditing = editingEvent !== null;

      const response = await fetch(
        isEditing
          ? `${API_URL}/kegiatan/${editingEvent}`
          : `${API_URL}/kegiatan`,
        {
          method: isEditing ? "PUT" : "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan kegiatan");
      }

      await fetchEvents();

      setEventForm({ ...emptyEventForm });
      setEditingEvent(null);
      setShowEventForm(false);

      setEventMessage(
        isEditing
          ? "Kegiatan berhasil diperbarui!"
          : "Kegiatan berhasil ditambahkan!"
      );
    } catch (error) {
      console.error("Gagal menyimpan kegiatan:", error);
      setEventMessage(error.message);
    } finally {
      setSavingEvent(false);
    }
  };

  // Mengisi formulir saat mengedit kegiatan
  const editEvent = (event) => {
    setEventForm({
      nama_kegiatan: event.nama_kegiatan || "",
      tanggal_kegiatan: event.tanggal_kegiatan
        ? String(event.tanggal_kegiatan).slice(0, 10)
        : "",
      lokasi: event.lokasi || "",
      deskripsi: event.deskripsi || "",
      status: event.status || "akan_datang",
      alasan_pembatalan: event.alasan_pembatalan || "",
      foto_kegiatan: null,
    });

    setEditingEvent(event.id);
    setEventMessage("");
    setShowEventForm(true);
  };

  // Menghapus kegiatan dari database
  const deleteEvent = async (id, namaKegiatan) => {
    const yakin = window.confirm(
      `Yakin ingin menghapus kegiatan "${namaKegiatan}"?`
    );

    if (!yakin) return;

    setEventMessage("");

    try {
      const response = await fetch(`${API_URL}/kegiatan/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus kegiatan");
      }

      await fetchEvents();

      setEventMessage("Kegiatan berhasil dihapus!");
    } catch (error) {
      console.error("Gagal menghapus kegiatan:", error);
      setEventMessage(error.message);
    }
  };

  // Mengambil pengumuman dari database
  const fetchAnnouncements = async () => {
    setAnnouncementLoading(true);

    try {
      const response = await fetch(`${API_URL}/admin/pengumuman`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data pengumuman");
      }

      const data = await response.json();

      setAnnouncements(data);
      setAnnouncementMessage("");
    } catch (error) {
      console.error("Gagal mengambil pengumuman:", error);

      setAnnouncementMessage(
        "Gagal mengambil pengumuman. Pastikan backend berjalan."
      );
    } finally {
      setAnnouncementLoading(false);
    }
  };

  // Memuat data ketika komponen dibuka
  useEffect(() => {
    fetchAnnouncements();
    fetchApplicants();
    fetchEvents();

    const interval = setInterval(() => {
      fetchApplicants();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Menyimpan atau memperbarui pengumuman
  const saveAnnouncement = async (e) => {
    e.preventDefault();

    setAnnouncementMessage("");
    setSavingAnnouncement(true);

    try {
      const isEditing = editingAnnouncement !== null;

      const url = isEditing
        ? `${API_URL}/pengumuman/${editingAnnouncement}`
        : `${API_URL}/pengumuman`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(announcementForm),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menyimpan pengumuman"
        );
      }

      await fetchAnnouncements();

      setAnnouncementForm({ ...emptyAnnouncementForm });
      setEditingAnnouncement(null);
      setShowAnnouncementForm(false);

      setAnnouncementMessage(
        isEditing
          ? "Pengumuman berhasil diperbarui!"
          : "Pengumuman berhasil disimpan ke database!"
      );
    } catch (error) {
      console.error("Gagal menyimpan pengumuman:", error);
      setAnnouncementMessage(error.message);
    } finally {
      setSavingAnnouncement(false);
    }
  };

  // Mengisi form untuk mengedit pengumuman
  const editAnnouncement = (item) => {
    setAnnouncementForm({
      judul: item.judul,
      isi_pengumuman: item.isi_pengumuman,
      kategori: item.kategori,
      status: item.status,
    });

    setEditingAnnouncement(item.id);
    setAnnouncementMessage("");
    setShowAnnouncementForm(true);
  };

  // Menghapus pengumuman dari database
  const deleteAnnouncement = async (id) => {
    const yakin = window.confirm(
      "Yakin ingin menghapus pengumuman ini?"
    );

    if (!yakin) return;

    setAnnouncementMessage("");

    try {
      const response = await fetch(
        `${API_URL}/pengumuman/${id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menghapus pengumuman"
        );
      }

      await fetchAnnouncements();

      setAnnouncementMessage("Pengumuman berhasil dihapus!");
    } catch (error) {
      console.error("Gagal menghapus pengumuman:", error);
      setAnnouncementMessage(error.message);
    }
  };

  // Pencarian data pendaftar
  const filteredApplicants = applicants.filter((item) =>
    `${item.nama} ${item.no_telepon} ${item.umur}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pageTitle =
    activeMenu === "Dashboard" ? "Dashboard" : activeMenu;

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <Mountain size={25} />
          </div>

          <div>
            <h2>WACANA</h2>
            <span>ADVENTURE ADMIN</span>
          </div>
        </div>

        <p className="admin-menu-label">MENU UTAMA</p>

        <nav className="admin-nav">
          {menus.map((menu) => {
            const Icon = menu.icon;

            return (
              <button
                key={menu.name}
                className={
                  activeMenu === menu.name ? "active" : ""
                }
                onClick={() => setActiveMenu(menu.name)}
              >
                <Icon size={19} />
                <span>{menu.name}</span>
              </button>
            );
          })}
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          <LogOut size={19} />
          <span>Keluar</span>
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p>WACANA ADVENTURE / ADMIN</p>
            <h2>{pageTitle}</h2>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <span>Administrator</span>
          </div>
        </header>

        <section className="admin-content">
          {/* DASHBOARD */}
          {activeMenu === "Dashboard" && (
            <>
              <div className="admin-welcome">
                <div>
                  <span>SELAMAT DATANG</span>
                  <h1>Halo, Admin!</h1>
                  <p>
                    Kelola seluruh informasi dan aktivitas
                    WACANA Adventure di sini.
                  </p>
                </div>

                <Mountain size={75} />
              </div>

              <div className="admin-stat-grid">
                <StatCard
                  icon={<Users />}
                  label="Total Pendaftar"
                  value={applicantLoading ? "..." : applicants.length}
                />

                <StatCard
                  icon={<FileText />}
                  label="Berkas Masuk"
                  value={applicantLoading ? "..." : applicants.length}
                />

                <StatCard
                  icon={<CalendarDays />}
                  label="Total Kegiatan"
                  value={events.length}
                />

                <StatCard
                  icon={<Megaphone />}
                  label="Pengumuman"
                  value={announcements.length}
                />
              </div>

              <div className="admin-panel">
                <h3>Aktivitas Pengelolaan</h3>

                <p>
                  Gunakan menu di sebelah kiri untuk mengelola
                  pendaftar, berkas, kegiatan, pengumuman,
                  dan galeri foto.
                </p>

                <div className="dashboard-shortcuts">
                  {menus.slice(1, 6).map((menu) => {
                    const Icon = menu.icon;

                    return (
                      <button
                        key={menu.name}
                        onClick={() => setActiveMenu(menu.name)}
                      >
                        <Icon size={20} />
                        <span>{menu.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* DATA PENDAFTAR */}
          {activeMenu === "Data Pendaftar" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Data Calon Anggota</h3>
                  <p>
                    Kelola informasi dan status seleksi
                    calon anggota WACANA.
                  </p>
                </div>

                <span className="total-label">
                  {applicants.length} Pendaftar
                </span>
              </div>

              <div className="admin-search">
                <Search size={18} />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama atau nomor telepon..."
                />
              </div>

              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama Pendaftar</th>
                      <th>Umur</th>
                      <th>Jenis Kelamin</th>
                      <th>No. Telepon</th>
                      <th>Riwayat Penyakit</th>
                      <th>Keterangan Penyakit</th>
                      <th>Status Seleksi</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {applicantLoading ? (
                      <tr>
                        <td colSpan="9" className="empty-cell">
                          Memuat data pendaftar...
                        </td>
                      </tr>
                    ) : applicantMessage ? (
                      <tr>
                        <td colSpan="9" className="empty-cell">
                          {applicantMessage}
                        </td>
                      </tr>
                    ) : filteredApplicants.length > 0 ? (
                      filteredApplicants.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>{item.nama}</td>
                          <td>{item.umur} Tahun</td>
                          <td>{item.jenis_kelamin}</td>
                          <td>{item.no_telepon}</td>
                          <td>{item.riwayat_penyakit || "-"}</td>
                          <td>{item.keterangan_penyakit || "-"}</td>

                          <td>
                            <select
                              className="status-select"
                              value={item.status_seleksi || "menunggu"}
                              onChange={(e) =>
                                changeStatus(item.id, e.target.value)
                              }
                            >
                              <option value="menunggu">Menunggu</option>
                              <option value="diterima">Diterima</option>
                              <option value="ditolak">Ditolak</option>
                            </select>
                          </td>

                          <td>
                            <button
                              type="button"
                              className="delete-applicant-button"
                              title="Hapus data pendaftar"
                              onClick={() =>
                                deleteApplicant(item.id, item.nama)
                              }
                            >
                              <Trash2 size={17} />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="9" className="empty-cell">
                          Belum ada data pendaftar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* UNGGAH BERKAS */}
          {activeMenu === "Unggah Berkas" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Pemeriksaan Berkas Pendaftar</h3>
                  <p>
                    Periksa kelengkapan dokumen yang dikirim
                    calon anggota.
                  </p>
                </div>
              </div>

              <div className="document-list">
                {applicants.map((item) => (
                  <div className="document-item" key={item.id}>
                    <div className="document-icon">
                      <FileText size={22} />
                    </div>

                    <div className="document-details">
                      <strong>{item.nama}</strong>
                      <span>
                        Umur: {item.umur} tahun · {item.no_telepon}
                      </span>
                    </div>

                    <span className="document-status">
                      <Clock size={15} />
                      Menunggu pemeriksaan
                    </span>

                    <button
                      className="small-action"
                      title="Lihat berkas"
                      onClick={() =>
                        alert(
                          "Fitur melihat berkas akan dihubungkan setelah data berkas terintegrasi."
                        )
                      }
                    >
                      <Eye size={17} />
                    </button>
                  </div>
                ))}

                {applicants.length === 0 && !applicantLoading && (
                  <p className="empty-cell">
                    Belum ada berkas pendaftar.
                  </p>
                )}
              </div>

              <p className="module-note">
                Pemeriksaan dan tampilan dokumen asli akan
                dihubungkan setelah fitur berkas terintegrasi.
              </p>
            </div>
          )}

          {/* KELOLA KEGIATAN */}
          {activeMenu === "Kelola Kegiatan UKM" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Daftar Kegiatan UKM</h3>
                  <p>
                    Tambahkan dan perbarui informasi kegiatan
                    WACANA Adventure.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    setEventForm({ ...emptyEventForm });
                    setEditingEvent(null);
                    setEventMessage("");
                    setShowEventForm(true);
                  }}
                >
                  <Plus size={17} />
                  Tambah Kegiatan
                </button>
              </div>

              {eventMessage && (
                <p className="module-note" role="status">
                  {eventMessage}
                </p>
              )}

              {showEventForm && (
                <form className="admin-form" onSubmit={saveEvent}>
                  <div className="form-title">
                    <h4>
                      {editingEvent
                        ? "Edit Kegiatan"
                        : "Tambah Kegiatan Baru"}
                    </h4>

                    <button
                      type="button"
                      onClick={() => {
                        setShowEventForm(false);
                        setEditingEvent(null);
                        setEventForm({ ...emptyEventForm });
                      }}
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <label>Nama Kegiatan</label>

                  <input
                    required
                    value={eventForm.nama_kegiatan}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        nama_kegiatan: e.target.value,
                      })
                    }
                    placeholder="Masukkan nama kegiatan"
                  />

                  <div className="form-two-columns">
                    <div>
                      <label>Tanggal</label>

                      <input
                        required
                        type="date"
                        value={eventForm.tanggal_kegiatan}
                        onChange={(e) =>
                          setEventForm({
                            ...eventForm,
                            tanggal_kegiatan: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div>
                      <label>Lokasi</label>

                      <input
                        required
                        value={eventForm.lokasi}
                        onChange={(e) =>
                          setEventForm({
                            ...eventForm,
                            lokasi: e.target.value,
                          })
                        }
                        placeholder="Lokasi kegiatan"
                      />
                    </div>
                  </div>

                  <label>Deskripsi</label>

                  <textarea
                    rows="3"
                    value={eventForm.deskripsi}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        deskripsi: e.target.value,
                      })
                    }
                    placeholder="Jelaskan kegiatan..."
                  />

                  <label>Status Kegiatan</label>

                  <select
                    value={eventForm.status}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="akan_datang">Akan Datang</option>
                    <option value="berlangsung">Berlangsung</option>
                    <option value="selesai">Selesai</option>
                    <option value="dibatalkan">Dibatalkan</option>
                  </select>

                  {eventForm.status === "dibatalkan" && (
                    <>
                      <label>Alasan Pembatalan</label>

                      <textarea
                        rows="2"
                        value={eventForm.alasan_pembatalan}
                        onChange={(e) =>
                          setEventForm({
                            ...eventForm,
                            alasan_pembatalan: e.target.value,
                          })
                        }
                        placeholder="Tuliskan alasan pembatalan kegiatan"
                      />
                    </>
                  )}

                  <label>Foto Kegiatan</label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        foto_kegiatan: e.target.files?.[0] || null,
                      })
                    }
                  />

                  {editingEvent && (
                    <p className="module-note">
                      Kosongkan pilihan foto jika ingin tetap menggunakan foto
                      yang sudah tersimpan.
                    </p>
                  )}

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingEvent}
                  >
                    <Save size={17} />
                    {savingEvent
                      ? "Menyimpan..."
                      : editingEvent
                        ? "Simpan Perubahan"
                        : "Simpan Kegiatan"}
                  </button>
                </form>
              )}

              {eventLoading ? (
                <p className="empty-cell">Memuat data kegiatan...</p>
              ) : (
                <div className="event-list">
                  {events.map((event) => (
                    <div className="event-item" key={event.id}>
                      <div className="event-date">
                        <CalendarDays size={20} />
                        <span>
                          {event.tanggal_kegiatan
                            ? new Date(
                                `${String(event.tanggal_kegiatan).slice(0, 10)}T00:00:00`
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </span>
                      </div>

                      <div className="event-info">
                        <strong>{event.nama_kegiatan}</strong>

                        <span>
                          {event.lokasi} ·{" "}
                          {event.deskripsi || "Tidak ada deskripsi"}
                        </span>

                        <span>
                          Status:{" "}
                          {{
                            akan_datang: "Akan Datang",
                            berlangsung: "Berlangsung",
                            selesai: "Selesai",
                            dibatalkan: "Dibatalkan",
                          }[event.status] ||
                            event.status ||
                            "Akan Datang"}
                        </span>

                        {event.status === "dibatalkan" &&
                          event.alasan_pembatalan && (
                            <span>
                              Alasan: {event.alasan_pembatalan}
                            </span>
                          )}

                        {event.foto_kegiatan && (
                          <a
                            href={`${API_URL}/uploads/${event.foto_kegiatan}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Lihat foto kegiatan
                          </a>
                        )}
                      </div>

                      <div className="item-actions">
                        <button
                          type="button"
                          onClick={() => editEvent(event)}
                          title="Edit"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className="delete-action"
                          onClick={() =>
                            deleteEvent(event.id, event.nama_kegiatan)
                          }
                          title="Hapus"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {events.length === 0 && (
                    <p className="empty-cell">Belum ada kegiatan.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* PENGUMUMAN */}
          {activeMenu === "Pengumuman" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Kelola Pengumuman</h3>
                  <p>
                    Buat informasi terbaru untuk calon anggota
                    dan pengunjung website.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    setAnnouncementForm({ ...emptyAnnouncementForm });
                    setEditingAnnouncement(null);
                    setAnnouncementMessage("");
                    setShowAnnouncementForm(true);
                  }}
                >
                  <Plus size={17} />
                  Buat Pengumuman
                </button>
              </div>

              {announcementMessage && (
                <p className="module-note" role="status">
                  {announcementMessage}
                </p>
              )}

              {showAnnouncementForm && (
                <form
                  className="admin-form"
                  onSubmit={saveAnnouncement}
                >
                  <div className="form-title">
                    <h4>
                      {editingAnnouncement
                        ? "Edit Pengumuman"
                        : "Pengumuman Baru"}
                    </h4>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAnnouncementForm(false);
                        setEditingAnnouncement(null);
                        setAnnouncementForm({
                          ...emptyAnnouncementForm,
                        });
                      }}
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <label>Judul Pengumuman</label>

                  <input
                    required
                    value={announcementForm.judul}
                    onChange={(e) =>
                      setAnnouncementForm({
                        ...announcementForm,
                        judul: e.target.value,
                      })
                    }
                    placeholder="Masukkan judul pengumuman"
                  />

                  <label>Isi Pengumuman</label>

                  <textarea
                    required
                    rows="4"
                    value={announcementForm.isi_pengumuman}
                    onChange={(e) =>
                      setAnnouncementForm({
                        ...announcementForm,
                        isi_pengumuman: e.target.value,
                      })
                    }
                    placeholder="Tulis isi pengumuman..."
                  />

                  <label>Kategori Pengumuman</label>

                  <select
                    value={announcementForm.kategori}
                    onChange={(e) =>
                      setAnnouncementForm({
                        ...announcementForm,
                        kategori: e.target.value,
                      })
                    }
                  >
                    <option value="pendaftaran">Pendaftaran</option>
                    <option value="seleksi">Seleksi</option>
                    <option value="kegiatan">Kegiatan</option>
                    <option value="informasi">Informasi</option>
                  </select>

                  <label>Status Pengumuman</label>

                  <select
                    value={announcementForm.status}
                    onChange={(e) =>
                      setAnnouncementForm({
                        ...announcementForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="draft">Simpan sebagai Draft</option>
                    <option value="diterbitkan">Terbitkan</option>
                  </select>

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingAnnouncement}
                  >
                    <Save size={17} />
                    {savingAnnouncement
                      ? "Menyimpan..."
                      : editingAnnouncement
                        ? "Simpan Perubahan"
                        : "Simpan Pengumuman"}
                  </button>
                </form>
              )}

              {announcementLoading ? (
                <p className="empty-cell">
                  Memuat pengumuman...
                </p>
              ) : (
                <div className="announcement-list">
                  {announcements.map((item) => (
                    <div
                      className="announcement-item"
                      key={item.id}
                    >
                      <div className="announcement-icon">
                        <Megaphone size={21} />
                      </div>

                      <div className="announcement-info">
                        <strong>{item.judul}</strong>

                        <span>
                          Kategori: {item.kategori} · Status: {item.status}
                        </span>

                        <p>{item.isi_pengumuman}</p>

                        <span>
                          {item.tanggal_terbit
                            ? new Date(
                                item.tanggal_terbit
                              ).toLocaleDateString("id-ID")
                            : "Belum diterbitkan"}
                        </span>
                      </div>

                      <div className="item-actions">
                        <button
                          onClick={() => editAnnouncement(item)}
                          title="Edit Pengumuman"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="delete-action"
                          onClick={() => deleteAnnouncement(item.id)}
                          title="Hapus Pengumuman"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {announcements.length === 0 && (
                    <p className="empty-cell">
                      Belum ada pengumuman.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* KELOLA GALERI */}
          {activeMenu === "Kelola Galeri" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Galeri Foto WACANA</h3>
                  <p>
                    Unggah dokumentasi kegiatan untuk galeri website.
                  </p>
                </div>

                <label className="primary-button upload-label">
                  <Upload size={17} />
                  Tambah Foto

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={handlePhotoUpload}
                  />
                </label>
              </div>

              <div className="admin-photo-grid">
                {photos.length === 0 ? (
                  <div className="gallery-empty">
                    <Images size={42} />
                    <h3>Belum Ada Foto</h3>
                    <p>Foto yang diunggah akan muncul di sini.</p>
                  </div>
                ) : (
                  photos.map((photo) => (
                    <div
                      className="admin-photo-card"
                      key={photo.id}
                    >
                      <img src={photo.url} alt={photo.name} />

                      <div className="admin-photo-info">
                        <span title={photo.name}>
                          {photo.name}
                        </span>

                        <button
                          onClick={() => deletePhoto(photo.id)}
                          title="Hapus foto"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PENGATURAN */}
          {activeMenu === "Pengaturan" && (
            <div className="admin-panel">
              <h3>Pengaturan Admin</h3>

              <p>
                Informasi akun yang sedang digunakan untuk
                mengelola website.
              </p>

              <div className="settings-profile">
                <div className="settings-avatar">A</div>

                <div>
                  <strong>Administrator</strong>
                  <span>Admin WACANA Adventure</span>
                </div>
              </div>

              <p className="module-note">
                Pengaturan akun dan perubahan kata sandi
                akan diaktifkan setelah sistem login
                terhubung sepenuhnya ke database.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="admin-stat-card">
      {icon}
      <p>{label}</p>
      <h2>{value}</h2>
    </div>
  );
}