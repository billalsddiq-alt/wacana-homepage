
import { useState } from "react";
import {
  LayoutDashboard, Users, FileText, CalendarDays,
  Megaphone, Images, Settings, LogOut, Mountain,
  Plus, Search, Trash2, Pencil, Upload, Eye,
  CheckCircle2, Clock, XCircle, Save, X
} from "lucide-react";
import "./AdminDashboard.css";

const initialApplicants = [
  { id: 1, name: "Andi Pratama", nim: "2026001", prodi: "Informatika", status: "Menunggu" },
  { id: 2, name: "Siti Rahma", nim: "2026002", prodi: "Sistem Informasi", status: "Diterima" },
  { id: 3, name: "Rizky Maulana", nim: "2026003", prodi: "Manajemen", status: "Menunggu" },
];

const initialEvents = [
  { id: 1, title: "Pendakian Gunung Salak", date: "2026-12-10", location: "Bogor", description: "Kegiatan pendakian dan pengenalan alam." },
  { id: 2, title: "Latihan Dasar Organisasi", date: "2026-12-20", location: "Kampus", description: "Pelatihan dasar bagi anggota baru." },
];

const initialAnnouncements = [
  { id: 1, title: "Pendaftaran Anggota Baru", date: "2026-11-12", content: "Pendaftaran anggota baru WACANA Adventure telah dibuka." },
];

export default function AdminDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [applicants, setApplicants] = useState(initialApplicants);
  const [events, setEvents] = useState(initialEvents);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [photos, setPhotos] = useState([]);
  const [search, setSearch] = useState("");
  const [eventForm, setEventForm] = useState({ title: "", date: "", location: "", description: "" });
  const [announcementForm, setAnnouncementForm] = useState({ title: "", content: "" });
  const [editingEvent, setEditingEvent] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);

  const menus = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Data Pendaftar", icon: Users },
    { name: "Unggah Berkas", icon: FileText },
    { name: "Kelola Kegiatan UKM", icon: CalendarDays },
    { name: "Pengumuman", icon: Megaphone },
    { name: "Kelola Galeri", icon: Images },
    { name: "Pengaturan", icon: Settings },
  ];

  const changeStatus = (id, status) => {
    setApplicants((prev) =>
      prev.map((item) => item.id === id ? { ...item, status } : item)
    );
  };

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

  const deletePhoto = (id) => {
    setPhotos((prev) => {
      const selected = prev.find((photo) => photo.id === id);
      if (selected) URL.revokeObjectURL(selected.url);
      return prev.filter((photo) => photo.id !== id);
    });
  };

  const saveEvent = (e) => {
    e.preventDefault();
    if (!eventForm.title || !eventForm.date || !eventForm.location) return;

    if (editingEvent) {
      setEvents((prev) =>
        prev.map((item) => item.id === editingEvent
          ? { ...item, ...eventForm }
          : item
        )
      );
    } else {
      setEvents((prev) => [...prev, { id: Date.now(), ...eventForm }]);
    }

    setEventForm({ title: "", date: "", location: "", description: "" });
    setEditingEvent(null);
    setShowEventForm(false);
  };

  const editEvent = (event) => {
    setEventForm({
      title: event.title,
      date: event.date,
      location: event.location,
      description: event.description,
    });
    setEditingEvent(event.id);
    setShowEventForm(true);
  };

  const saveAnnouncement = (e) => {
    e.preventDefault();
    if (!announcementForm.title || !announcementForm.content) return;

    setAnnouncements((prev) => [
      { id: Date.now(), ...announcementForm, date: new Date().toISOString().slice(0, 10) },
      ...prev,
    ]);

    setAnnouncementForm({ title: "", content: "" });
    setShowAnnouncementForm(false);
  };

  const filteredApplicants = applicants.filter((item) =>
    `${item.name} ${item.nim} ${item.prodi}`.toLowerCase().includes(search.toLowerCase())
  );

  const pageTitle = activeMenu === "Dashboard" ? "Dashboard" : activeMenu;

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon"><Mountain size={25} /></div>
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
                className={activeMenu === menu.name ? "active" : ""}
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

          {activeMenu === "Dashboard" && (
            <>
              <div className="admin-welcome">
                <div>
                  <span>SELAMAT DATANG</span>
                  <h1>Halo, Admin!</h1>
                  <p>Kelola seluruh informasi dan aktivitas WACANA Adventure di sini.</p>
                </div>
                <Mountain size={75} />
              </div>

              <div className="admin-stat-grid">
                <StatCard icon={<Users />} label="Total Pendaftar" value={applicants.length} />
                <StatCard icon={<FileText />} label="Berkas Masuk" value={applicants.length} />
                <StatCard icon={<CalendarDays />} label="Total Kegiatan" value={events.length} />
                <StatCard icon={<Megaphone />} label="Pengumuman" value={announcements.length} />
              </div>

              <div className="admin-panel">
                <h3>Aktivitas Pengelolaan</h3>
                <p>Gunakan menu di sebelah kiri untuk mengelola pendaftar, berkas, kegiatan, pengumuman, dan galeri foto.</p>
                <div className="dashboard-shortcuts">
                  {menus.slice(1, 6).map((menu) => {
                    const Icon = menu.icon;
                    return (
                      <button key={menu.name} onClick={() => setActiveMenu(menu.name)}>
                        <Icon size={20} />
                        <span>{menu.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeMenu === "Data Pendaftar" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Data Calon Anggota</h3>
                  <p>Kelola informasi dan status seleksi calon anggota WACANA.</p>
                </div>
                <span className="total-label">{applicants.length} Pendaftar</span>
              </div>

              <div className="admin-search">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NIM, atau program studi..."
                />
              </div>

              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Nama Pendaftar</th>
                      <th>NIM</th>
                      <th>Program Studi</th>
                      <th>Status Seleksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplicants.map((item, index) => (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td>{item.name}</td>
                        <td>{item.nim}</td>
                        <td>{item.prodi}</td>
                        <td>
                          <select
                            className="status-select"
                            value={item.status}
                            onChange={(e) => changeStatus(item.id, e.target.value)}
                          >
                            <option>Menunggu</option>
                            <option>Diterima</option>
                            <option>Ditolak</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                    {filteredApplicants.length === 0 && (
                      <tr><td colSpan="5" className="empty-cell">Data tidak ditemukan.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeMenu === "Unggah Berkas" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Pemeriksaan Berkas Pendaftar</h3>
                  <p>Periksa kelengkapan dokumen yang dikirim calon anggota.</p>
                </div>
              </div>
              <div className="document-list">
                {applicants.map((item) => (
                  <div className="document-item" key={item.id}>
                    <div className="document-icon"><FileText size={22} /></div>
                    <div className="document-details">
                      <strong>{item.name}</strong>
                      <span>NIM: {item.nim} · Berkas pendaftaran</span>
                    </div>
                    <span className="document-status"><Clock size={15} /> Menunggu pemeriksaan</span>
                    <button className="small-action" title="Lihat berkas" onClick={() => alert("Fitur melihat berkas akan dihubungkan setelah database dibuat.")}>
                      <Eye size={17} />
                    </button>
                  </div>
                ))}
              </div>
              <p className="module-note">Data berkas di halaman ini masih contoh. Dokumen asli akan ditampilkan setelah terhubung ke database.</p>
            </div>
          )}

          {activeMenu === "Kelola Kegiatan UKM" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Daftar Kegiatan UKM</h3>
                  <p>Tambahkan dan perbarui informasi kegiatan WACANA Adventure.</p>
                </div>
                <button className="primary-button" onClick={() => {
                  setEventForm({ title: "", date: "", location: "", description: "" });
                  setEditingEvent(null);
                  setShowEventForm(true);
                }}>
                  <Plus size={17} /> Tambah Kegiatan
                </button>
              </div>

              {showEventForm && (
                <form className="admin-form" onSubmit={saveEvent}>
                  <div className="form-title">
                    <h4>{editingEvent ? "Edit Kegiatan" : "Tambah Kegiatan Baru"}</h4>
                    <button type="button" onClick={() => setShowEventForm(false)}><X size={19} /></button>
                  </div>
                  <label>Nama Kegiatan</label>
                  <input required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="Masukkan nama kegiatan" />
                  <div className="form-two-columns">
                    <div>
                      <label>Tanggal</label>
                      <input required type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} />
                    </div>
                    <div>
                      <label>Lokasi</label>
                      <input required value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} placeholder="Lokasi kegiatan" />
                    </div>
                  </div>
                  <label>Deskripsi</label>
                  <textarea value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} placeholder="Jelaskan kegiatan..." rows="3" />
                  <button className="primary-button" type="submit"><Save size={17} /> Simpan Kegiatan</button>
                </form>
              )}

              <div className="event-list">
                {events.map((event) => (
                  <div className="event-item" key={event.id}>
                    <div className="event-date"><CalendarDays size={20} /><span>{event.date}</span></div>
                    <div className="event-info">
                      <strong>{event.title}</strong>
                      <span>{event.location} · {event.description}</span>
                    </div>
                    <div className="item-actions">
                      <button onClick={() => editEvent(event)} title="Edit"><Pencil size={17} /></button>
                      <button className="delete-action" onClick={() => setEvents((prev) => prev.filter((item) => item.id !== event.id))} title="Hapus"><Trash2 size={17} /></button>
                    </div>
                  </div>
                ))}
                {events.length === 0 && <p className="empty-cell">Belum ada kegiatan.</p>}
              </div>
            </div>
          )}

          {activeMenu === "Pengumuman" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Kelola Pengumuman</h3>
                  <p>Buat informasi terbaru untuk calon anggota dan pengunjung website.</p>
                </div>
                <button className="primary-button" onClick={() => setShowAnnouncementForm(true)}>
                  <Plus size={17} /> Buat Pengumuman
                </button>
              </div>

              {showAnnouncementForm && (
                <form className="admin-form" onSubmit={saveAnnouncement}>
                  <div className="form-title">
                    <h4>Pengumuman Baru</h4>
                    <button type="button" onClick={() => setShowAnnouncementForm(false)}><X size={19} /></button>
                  </div>
                  <label>Judul Pengumuman</label>
                  <input required value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} placeholder="Masukkan judul pengumuman" />
                  <label>Isi Pengumuman</label>
                  <textarea required rows="4" value={announcementForm.content} onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })} placeholder="Tulis isi pengumuman..." />
                  <button className="primary-button" type="submit"><Save size={17} /> Terbitkan</button>
                </form>
              )}

              <div className="announcement-list">
                {announcements.map((item) => (
                  <div className="announcement-item" key={item.id}>
                    <div className="announcement-icon"><Megaphone size={21} /></div>
                    <div className="announcement-info">
                      <strong>{item.title}</strong>
                      <span>{item.date}</span>
                      <p>{item.content}</p>
                    </div>
                    <button className="delete-action" onClick={() => setAnnouncements((prev) => prev.filter((announcement) => announcement.id !== item.id))} title="Hapus"><Trash2 size={17} /></button>
                  </div>
                ))}
                {announcements.length === 0 && <p className="empty-cell">Belum ada pengumuman.</p>}
              </div>
            </div>
          )}

          {activeMenu === "Kelola Galeri" && (
            <div className="admin-panel">
              <div className="module-heading">
                <div>
                  <h3>Galeri Foto WACANA</h3>
                  <p>Unggah dokumentasi kegiatan untuk galeri website.</p>
                </div>
                <label className="primary-button upload-label">
                  <Upload size={17} /> Tambah Foto
                  <input type="file" accept="image/*" multiple hidden onChange={handlePhotoUpload} />
                </label>
              </div>

              <div className="admin-photo-grid">
                {photos.length === 0 ? (
                  <div className="gallery-empty">
                    <Images size={42} />
                    <h3>Belum Ada Foto</h3>
                    <p>Foto yang diunggah akan muncul di sini.</p>
                  </div>
                ) : photos.map((photo) => (
                  <div className="admin-photo-card" key={photo.id}>
                    <img src={photo.url} alt={photo.name} />
                    <div className="admin-photo-info">
                      <span title={photo.name}>{photo.name}</span>
                      <button onClick={() => deletePhoto(photo.id)} title="Hapus foto"><Trash2 size={17} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeMenu === "Pengaturan" && (
            <div className="admin-panel">
              <h3>Pengaturan Admin</h3>
              <p>Informasi akun yang sedang digunakan untuk mengelola website.</p>
              <div className="settings-profile">
                <div className="settings-avatar">A</div>
                <div><strong>Administrator</strong><span>Admin WACANA Adventure</span></div>
              </div>
              <p className="module-note">Pengaturan akun dan perubahan kata sandi akan diaktifkan setelah sistem login terhubung ke database.</p>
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
