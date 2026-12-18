
import { useState, useEffect } from "react";
import Swal from "sweetalert2";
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
  Save,
  X,
  ShieldCheck,
} from "lucide-react";

import "./AdminDashboard.css";

const API_URL = "http://localhost:5000";

const apiFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    credentials: "include",
  });

const getUploadUrl = (filePath) => {
  if (!filePath) return "";
  if (/^https?:\/\//i.test(filePath)) return filePath;
  if (filePath.startsWith("/")) return `${API_URL}${filePath}`;
  return `${API_URL}/uploads/${filePath}`;
};

// Membandingkan data agar state tidak diperbarui jika isinya sama
const isSameData = (oldData, newData) =>
  JSON.stringify(oldData) === JSON.stringify(newData);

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

export default function AdminDashboard({ admin, onLogout }) {
  const namaAdmin =
    admin?.nama_admin || admin?.username || "Administrator";

  const inisialAdmin = namaAdmin.charAt(0).toUpperCase();
  const isSuperAdmin = admin?.role === "admin_utama";

  const [activeMenu, setActiveMenu] = useState("Dashboard");

  // DATA PENDAFTAR
  const [applicants, setApplicants] = useState([]);
  const [applicantLoading, setApplicantLoading] = useState(false);
  const [applicantMessage, setApplicantMessage] = useState("");
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [search, setSearch] = useState("");
  const [updatingApplicantId, setUpdatingApplicantId] = useState(null);

  // KEGIATAN
  const [events, setEvents] = useState([]);
  const [eventLoading, setEventLoading] = useState(false);
  const [eventMessage, setEventMessage] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventForm, setEventForm] = useState({ ...emptyEventForm });
  const [editingEvent, setEditingEvent] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);

  // PENGUMUMAN
  const [announcements, setAnnouncements] = useState([]);
  const [announcementForm, setAnnouncementForm] = useState({
    ...emptyAnnouncementForm,
  });
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  // GALERI
  const [photos, setPhotos] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryMessage, setGalleryMessage] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  // PROFIL SUPER ADMIN
  const [adminProfile, setAdminProfile] = useState({
    nama_admin: admin?.nama_admin || "",
    username: admin?.username || "",
  });
  const [passwordLama, setPasswordLama] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // MANAJEMEN ADMIN
  const [adminList, setAdminList] = useState([]);
  const [adminForm, setAdminForm] = useState({
    nama_admin: "",
    username: "",
    password: "",
  });
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [passwordAdminBaru, setPasswordAdminBaru] = useState("");
  const [savingAdmin, setSavingAdmin] = useState(false);

  // MENU
  const menus = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Data Pendaftar", icon: Users },
    { name: "Unggah Berkas", icon: FileText },
    { name: "Kelola Kegiatan UKM", icon: CalendarDays },
    { name: "Pengumuman", icon: Megaphone },
    { name: "Kelola Galeri", icon: Images },
    ...(isSuperAdmin
      ? [
          { name: "Pengaturan", icon: Settings },
          { name: "Manajemen Admin", icon: ShieldCheck },
        ]
      : []),
  ];

  // ==========================================
  // DATA PENDAFTAR
  // ==========================================

  const fetchApplicants = async (showLoading = true) => {
    if (showLoading) {
      setApplicantLoading(true);
    }

    try {
      const response = await apiFetch(`${API_URL}/pendaftaran`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Gagal mengambil data pendaftar");
      }

      const data = await response.json();
      const newApplicants = Array.isArray(data) ? data : [];

      // Perbarui state hanya jika data berubah
      setApplicants((prev) => {
        if (isSameData(prev, newApplicants)) {
          return prev;
        }

        return newApplicants;
      });

      setApplicantMessage("");
    } catch (error) {
      console.error("Gagal mengambil pendaftar:", error);

      setApplicantMessage(
        "Gagal mengambil data pendaftar. Pastikan backend berjalan."
      );
    } finally {
      // Saat refresh otomatis, loading tidak ditampilkan
      if (showLoading) {
        setApplicantLoading(false);
      }
    }
  };

  const changeStatus = async (id, status) => {
    const previousApplicants = [...applicants];

    setApplicants((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status_seleksi: status }
          : item
      )
    );

    setUpdatingApplicantId(id);

    try {
      const response = await apiFetch(
        `${API_URL}/pendaftaran/${id}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status_seleksi: status }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengubah status seleksi"
        );
      }

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Status seleksi berhasil diperbarui",
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      setApplicants(previousApplicants);

      Swal.fire(
        "Gagal!",
        error.message || "Status seleksi gagal diperbarui.",
        "error"
      );
    } finally {
      setUpdatingApplicantId(null);
    }
  };

  const deleteApplicant = async (id, nama) => {
    const konfirmasi = await Swal.fire({
      title: "Hapus Data Pendaftar?",
      text: `Apakah lu yakin ingin menghapus data ${nama}? Data yang dihapus tidak dapat dikembalikan.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true,
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(`${API_URL}/pendaftaran/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menghapus data pendaftar"
        );
      }

      await fetchApplicants();

      Swal.fire({
        title: "Berhasil Dihapus!",
        text: `Data pendaftar ${nama} berhasil dihapus.`,
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Gagal Menghapus!", error.message, "error");
    }
  };

  // ==========================================
  // KELOLA GALERI
  // ==========================================

  const fetchGallery = async (showLoading = true) => {
    if (showLoading) {
      setGalleryLoading(true);
    }

    try {
      const response = await apiFetch(`${API_URL}/galeri`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil foto galeri"
        );
      }

      const newPhotos = Array.isArray(result) ? result : [];

      // Perbarui state hanya jika data berubah
      setPhotos((prev) => {
        if (isSameData(prev, newPhotos)) {
          return prev;
        }

        return newPhotos;
      });

      setGalleryMessage("");
    } catch (error) {
      console.error("Gagal mengambil galeri:", error);

      setGalleryMessage(
        "Gagal mengambil foto galeri. Pastikan backend berjalan."
      );
    } finally {
      if (showLoading) {
        setGalleryLoading(false);
      }
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    setUploadingPhotos(true);
    setGalleryMessage("");

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("foto_galeri", file);

        const response = await apiFetch(`${API_URL}/galeri`, {
          method: "POST",
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengunggah foto"
          );
        }
      }

      await fetchGallery(false);

      Swal.fire({
        title: "Berhasil!",
        text: "Foto berhasil diunggah ke galeri.",
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Upload Gagal!", error.message, "error");
    } finally {
      setUploadingPhotos(false);
      e.target.value = "";
    }
  };

  const deletePhoto = async (id) => {
    const konfirmasi = await Swal.fire({
      title: "Hapus Foto?",
      text: "Foto yang dihapus tidak dapat dikembalikan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(`${API_URL}/galeri/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus foto");
      }

      await fetchGallery(false);

      Swal.fire({
        title: "Berhasil!",
        text: "Foto berhasil dihapus.",
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    }
  };

  // ==========================================
  // KELOLA KEGIATAN
  // ==========================================

  const fetchEvents = async () => {
    setEventLoading(true);

    try {
      const response = await apiFetch(`${API_URL}/kegiatan`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data kegiatan");
      }

      const data = await response.json();
      setEvents(data);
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

  const saveEvent = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    setEventMessage("");

    try {
      const formData = new FormData();

      formData.append("nama_kegiatan", eventForm.nama_kegiatan);
      formData.append("tanggal_kegiatan", eventForm.tanggal_kegiatan);
      formData.append("lokasi", eventForm.lokasi);
      formData.append("deskripsi", eventForm.deskripsi);
      formData.append("status", eventForm.status);
      formData.append(
        "alasan_pembatalan",
        eventForm.alasan_pembatalan
      );

      if (eventForm.foto_kegiatan instanceof File) {
        formData.append("foto_kegiatan", eventForm.foto_kegiatan);
      }

      const isEditing = editingEvent !== null;

      const url = isEditing
        ? `${API_URL}/kegiatan/${editingEvent}`
        : `${API_URL}/kegiatan`;

      const response = await apiFetch(url, {
        method: isEditing ? "PUT" : "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menyimpan kegiatan"
        );
      }

      await fetchEvents();

      setEventForm({ ...emptyEventForm });
      setEditingEvent(null);
      setShowEventForm(false);

      Swal.fire({
        title: "Berhasil!",
        text: isEditing
          ? "Kegiatan berhasil diperbarui."
          : "Kegiatan berhasil ditambahkan.",
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    } finally {
      setSavingEvent(false);
    }
  };

  const editEvent = (item) => {
    setEventForm({
      nama_kegiatan: item.nama_kegiatan || "",
      tanggal_kegiatan: item.tanggal_kegiatan
        ? item.tanggal_kegiatan.slice(0, 10)
        : "",
      lokasi: item.lokasi || "",
      deskripsi: item.deskripsi || "",
      status: item.status || "akan_datang",
      alasan_pembatalan: item.alasan_pembatalan || "",
      foto_kegiatan: null,
    });

    setEditingEvent(item.id);
    setShowEventForm(true);
  };

  const deleteEvent = async (id) => {
    const konfirmasi = await Swal.fire({
      title: "Hapus Kegiatan?",
      text: "Data kegiatan yang dihapus tidak dapat dikembalikan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(`${API_URL}/kegiatan/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menghapus kegiatan"
        );
      }

      await fetchEvents();

      Swal.fire({
        title: "Berhasil!",
        text: "Kegiatan berhasil dihapus.",
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Gagal Menghapus Kegiatan!", error.message, "error");
    }
  };

  // ==========================================
  // KELOLA PENGUMUMAN
  // ==========================================

  const fetchAnnouncements = async () => {
    setAnnouncementLoading(true);

    try {
      const response = await apiFetch(
        `${API_URL}/admin/pengumuman`
      );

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

  const saveAnnouncement = async (e) => {
    e.preventDefault();
    setAnnouncementMessage("");
    setSavingAnnouncement(true);

    try {
      const isEditing = editingAnnouncement !== null;

      const url = isEditing
        ? `${API_URL}/pengumuman/${editingAnnouncement}`
        : `${API_URL}/pengumuman`;

      const response = await apiFetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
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
      setAnnouncementMessage(error.message);
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const editAnnouncement = (item) => {
    setAnnouncementForm({
      judul: item.judul || "",
      isi_pengumuman: item.isi_pengumuman || "",
      kategori: item.kategori || "informasi",
      status: item.status || "draft",
    });

    setEditingAnnouncement(item.id);
    setAnnouncementMessage("");
    setShowAnnouncementForm(true);
  };

  const deleteAnnouncement = async (id) => {
    const konfirmasi = await Swal.fire({
      title: "Hapus Pengumuman?",
      text: "Apakah lu yakin ingin menghapus pengumuman ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
      reverseButtons: true,
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(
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

      Swal.fire({
        title: "Pengumuman Berhasil Dihapus!",
        text: "Pengumuman sudah berhasil dihapus.",
        icon: "success",
        confirmButtonColor: "#166534",
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      Swal.fire("Gagal Menghapus Pengumuman!", error.message, "error");
    }
  };

  // ==========================================
  // PENGATURAN SUPER ADMIN
  // ==========================================

  const fetchAdminProfile = async () => {
    const response = await apiFetch(`${API_URL}/admin/profile`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Gagal mengambil profil");
    }

    setAdminProfile({
      nama_admin: result.nama_admin || "",
      username: result.username || "",
    });
  };

  const saveAdminProfile = async (e) => {
    e.preventDefault();

    if (!passwordLama) {
      Swal.fire(
        "Perhatian",
        "Masukkan password lama terlebih dahulu.",
        "warning"
      );
      return;
    }

    if (passwordBaru && passwordBaru.length < 8) {
      Swal.fire(
        "Perhatian",
        "Password baru minimal 8 karakter.",
        "warning"
      );
      return;
    }

    setSavingProfile(true);

    try {
      const response = await apiFetch(`${API_URL}/admin/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_admin: adminProfile.nama_admin,
          username: adminProfile.username,
          password_lama: passwordLama,
          password_baru: passwordBaru,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal memperbarui akun"
        );
      }

      setPasswordLama("");
      setPasswordBaru("");

      await fetchAdminProfile();

      Swal.fire({
        title: "Berhasil!",
        text: "Informasi akun Super Admin berhasil diperbarui.",
        icon: "success",
        confirmButtonColor: "#166534",
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // ==========================================
  // MANAJEMEN ADMIN
  // ==========================================

  const fetchAdminList = async () => {
    const response = await apiFetch(`${API_URL}/admin/manajemen`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Gagal mengambil daftar admin"
      );
    }

    setAdminList(Array.isArray(result) ? result : []);
  };

  const saveNewAdmin = async (e) => {
    e.preventDefault();

    if (adminForm.password.length < 8) {
      Swal.fire(
        "Perhatian",
        "Password minimal 8 karakter.",
        "warning"
      );
      return;
    }

    setSavingAdmin(true);

    try {
      const response = await apiFetch(
        `${API_URL}/admin/manajemen`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(adminForm),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menambahkan admin"
        );
      }

      setAdminForm({
        nama_admin: "",
        username: "",
        password: "",
      });

      await fetchAdminList();

      Swal.fire({
        title: "Berhasil!",
        text: "Akun admin baru berhasil ditambahkan.",
        icon: "success",
        confirmButtonColor: "#166534",
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    } finally {
      setSavingAdmin(false);
    }
  };

  const updateAdmin = async (e) => {
    e.preventDefault();

    if (!editingAdmin) return;

    if (passwordAdminBaru && passwordAdminBaru.length < 8) {
      Swal.fire(
        "Perhatian",
        "Password minimal 8 karakter.",
        "warning"
      );
      return;
    }

    setSavingAdmin(true);

    try {
      const response = await apiFetch(
        `${API_URL}/admin/manajemen/${editingAdmin.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nama_admin: editingAdmin.nama_admin,
            username: editingAdmin.username,
            password_baru: passwordAdminBaru,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal memperbarui admin"
        );
      }

      setEditingAdmin(null);
      setPasswordAdminBaru("");

      await fetchAdminList();

      Swal.fire({
        title: "Berhasil!",
        text: "Akun admin berhasil diperbarui.",
        icon: "success",
        confirmButtonColor: "#166534",
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    } finally {
      setSavingAdmin(false);
    }
  };

  const deleteAdmin = async (id, nama) => {
    const konfirmasi = await Swal.fire({
      title: "Hapus Akun Admin?",
      text: `Yakin ingin menghapus akun ${nama}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(
        `${API_URL}/admin/manajemen/${id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menghapus admin"
        );
      }

      await fetchAdminList();

      Swal.fire({
        title: "Berhasil!",
        text: `Akun ${nama} berhasil dihapus.`,
        icon: "success",
        confirmButtonColor: "#166534",
      });
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    }
  };

  // ==========================================
  // LOAD DATA
  // ==========================================

 useEffect(() => {
  fetchAnnouncements();
  fetchApplicants();
  fetchEvents();
  fetchGallery();

  const interval = setInterval(() => {
    fetchApplicants(false);
    fetchGallery(false);
  }, 5000);

  return () => clearInterval(interval);
}, []);

  useEffect(() => {
    if (!isSuperAdmin) {
      if (
        activeMenu === "Pengaturan" ||
        activeMenu === "Manajemen Admin"
      ) {
        setActiveMenu("Dashboard");
      }

      return;
    }

    fetchAdminProfile().catch((error) =>
      console.error(
        "Gagal mengambil profil Super Admin:",
        error
      )
    );

    fetchAdminList().catch((error) =>
      console.error(
        "Gagal mengambil daftar admin:",
        error
      )
    );
  }, [isSuperAdmin]);

  // ==========================================
  // PENCARIAN DAN LOGOUT
  // ==========================================

  const filteredApplicants = applicants.filter((item) =>
    `${item.nama} ${item.no_telepon} ${item.umur}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pageTitle =
    activeMenu === "Dashboard" ? "Dashboard" : activeMenu;

  const handleLogout = async () => {
    const konfirmasi = await Swal.fire({
      title: "Keluar dari Dashboard?",
      text: "Apakah kamu yakin ingin mengakhiri sesi admin?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Keluar",
      cancelButtonText: "Batal",
      confirmButtonColor: "#166534",
      cancelButtonColor: "#64748b",
    });

    if (!konfirmasi.isConfirmed) return;

    try {
      const response = await apiFetch(
        `${API_URL}/auth/logout`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        throw new Error("Gagal mengakhiri sesi login.");
      }

      await Swal.fire({
        icon: "success",
        title: "Berhasil Logout!",
        text: "Kamu telah keluar dari dashboard.",
        timer: 1500,
        showConfirmButton: false,
      });

      onLogout();
    } catch (error) {
      Swal.fire("Logout Gagal!", error.message, "error");
    }
  };

  // ==========================================
  // TAMPILAN
  // ==========================================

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

        <button className="admin-logout" onClick={handleLogout}>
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
            <div className="admin-avatar">{inisialAdmin}</div>
            <span>{namaAdmin}</span>
          </div>
        </header>

        <section className="admin-content">
          {/* DASHBOARD */}
          {activeMenu === "Dashboard" && (
            <>
              <div className="admin-welcome">
                <div>
                  <span>SELAMAT DATANG</span>
                  <h1>Halo, {namaAdmin}!</h1>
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
                  value={applicants.length}
                />

                <StatCard
                  icon={<CalendarDays />}
                  label="Total Kegiatan"
                  value={events.length}
                />

                <StatCard
                  icon={<Megaphone />}
                  label="Total Pengumuman"
                  value={announcements.length}
                />

                <StatCard
                  icon={<Images />}
                  label="Total Foto Galeri"
                  value={photos.length}
                />
              </div>

              <div className="admin-panel">
                <h3>Informasi Dashboard</h3>
                <p>
                  Selamat datang di halaman administrator WACANA
                  Adventure. Gunakan menu di sebelah kiri untuk
                  mengelola seluruh informasi website.
                </p>
              </div>
            </>
          )}

          {/* DATA PENDAFTAR */}
          {activeMenu === "Data Pendaftar" && (
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h3>Data Pendaftar</h3>
                  <p>
                    Kelola data calon anggota WACANA Adventure.
                  </p>
                </div>
              </div>

              <div className="admin-search">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Cari nama, nomor telepon, atau umur..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {applicantMessage && (
                <p className="module-message error">
                  {applicantMessage}
                </p>
              )}

              {applicantLoading ? (
                <p className="module-note">
                  Memuat data pendaftar...
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Nama</th>
                        <th>Umur</th>
                        <th>Jenis Kelamin</th>
                        <th>No. Telepon</th>
                        <th>Status</th>
                        <th>Riwayat Penyakit</th>
                        <th>Seleksi</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredApplicants.length > 0 ? (
                        filteredApplicants.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.nama}</td>
                            <td>{item.umur}</td>
                            <td>{item.jenis_kelamin}</td>
                            <td>{item.no_telepon}</td>
                            <td>{item.status}</td>
                            <td>
                              {item.riwayat_penyakit || "-"}
                            </td>

                            <td>
                              <select
                                className={`selection-status status-${item.status_seleksi || "menunggu"}`}
                                value={
                                  item.status_seleksi || "menunggu"
                                }
                                disabled={
                                  updatingApplicantId === item.id
                                }
                                onChange={(e) =>
                                  changeStatus(
                                    item.id,
                                    e.target.value
                                  )
                                }
                              >
                                <option value="menunggu">
                                  Menunggu
                                </option>
                                <option value="diterima">
                                  Diterima
                                </option>
                                <option value="ditolak">
                                  Ditolak
                                </option>
                              </select>
                            </td>

                            <td>
                              <div className="table-actions">
                                <button
                                  className="action-delete"
                                  onClick={() =>
                                    deleteApplicant(
                                      item.id,
                                      item.nama
                                    )
                                  }
                                  title="Hapus"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="9"
                            className="empty-table"
                          >
                            Belum ada data pendaftar.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* UNGGAH BERKAS */}
          {activeMenu === "Unggah Berkas" && (
            <div className="admin-panel">
              <h3>Unggah Berkas</h3>
              <p>
                Kelola berkas dan foto kegiatan pendaftar.
              </p>

              {applicantLoading ? (
                <p className="module-note">
                  Memuat data...
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Nama Pendaftar</th>
                        <th>Foto Kegiatan</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {applicants.length > 0 ? (
                        applicants.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.nama}</td>
                            <td>
                              {item.foto_kegiatan ? (
                                <a
                                  href={getUploadUrl(
                                    item.foto_kegiatan
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Lihat berkas
                                </a>
                              ) : (
                                "Belum ada berkas"
                              )}
                            </td>

                            <td>
                              <button
                                className="action-view"
                                onClick={() =>
                                  setSelectedApplicant(item)
                                }
                                title="Lihat detail berkas"
                              >
                                <Eye size={17} />
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="4"
                            className="empty-table"
                          >
                            Belum ada berkas pendaftar.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* MODAL DETAIL BERKAS */}
              {selectedApplicant && (
                <div
                  className="admin-modal-overlay"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) {
                      setSelectedApplicant(null);
                    }
                  }}
                >
                  <div className="admin-modal">
                    <div className="modal-heading">
                      <h3>Detail Berkas Pendaftar</h3>

                      <button
                        onClick={() =>
                          setSelectedApplicant(null)
                        }
                        className="modal-close"
                        type="button"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <div className="detail-list">
                      <p>
                        <strong>Nama:</strong>{" "}
                        {selectedApplicant.nama}
                      </p>

                      <p>
                        <strong>Umur:</strong>{" "}
                        {selectedApplicant.umur}
                      </p>

                      <p>
                        <strong>Jenis Kelamin:</strong>{" "}
                        {selectedApplicant.jenis_kelamin}
                      </p>

                      <p>
                        <strong>No. Telepon:</strong>{" "}
                        {selectedApplicant.no_telepon}
                      </p>

                      <p>
                        <strong>Status:</strong>{" "}
                        {selectedApplicant.status}
                      </p>

                      <p>
                        <strong>Pengalaman Mendaki:</strong>{" "}
                        {selectedApplicant.pengalaman_mendaki || "-"}
                      </p>

                      <p>
                        <strong>Riwayat Penyakit:</strong>{" "}
                        {selectedApplicant.riwayat_penyakit || "-"}
                      </p>

                      <p>
                        <strong>Keterangan Penyakit:</strong>{" "}
                        {selectedApplicant.keterangan_penyakit || "-"}
                      </p>
                    </div>

                    <div className="detail-photo">
                      <p>
                        <strong>Foto Kegiatan:</strong>
                      </p>

                      {selectedApplicant.foto_kegiatan ? (
                        <>
                          <img
                            src={getUploadUrl(
                              selectedApplicant.foto_kegiatan
                            )}
                            alt={`Foto kegiatan ${selectedApplicant.nama}`}
                          />

                          <a
                            href={getUploadUrl(
                              selectedApplicant.foto_kegiatan
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="admin-primary-button"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              textDecoration: "none",
                              marginTop: "12px",
                            }}
                          >
                            <Eye size={17} />
                            Buka Berkas
                          </a>
                        </>
                      ) : (
                        <p className="module-note">
                          Pendaftar ini belum mengunggah foto kegiatan.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* KELOLA KEGIATAN UKM */}
          {activeMenu === "Kelola Kegiatan UKM" && (
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h3>Kelola Kegiatan UKM</h3>
                  <p>
                    Tambah, ubah, dan hapus kegiatan WACANA.
                  </p>
                </div>

                <button
                  className="admin-primary-button"
                  onClick={() => {
                    setEventForm({ ...emptyEventForm });
                    setEditingEvent(null);
                    setShowEventForm(true);
                  }}
                >
                  <Plus size={17} />
                  Tambah Kegiatan
                </button>
              </div>

              {eventMessage && (
                <p className="module-message error">
                  {eventMessage}
                </p>
              )}

              {eventLoading ? (
                <p className="module-note">
                  Memuat kegiatan...
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Nama Kegiatan</th>
                        <th>Tanggal</th>
                        <th>Lokasi</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {events.length > 0 ? (
                        events.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.nama_kegiatan}</td>
                            <td>
                              {item.tanggal_kegiatan
                                ? new Date(
                                    item.tanggal_kegiatan
                                  ).toLocaleDateString("id-ID")
                                : "-"}
                            </td>
                            <td>{item.lokasi || "-"}</td>
                            <td>{item.status || "-"}</td>

                            <td>
                              <div className="table-actions">
                                <button
                                  className="action-edit"
                                  onClick={() => editEvent(item)}
                                  title="Edit"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  className="action-delete"
                                  onClick={() =>
                                    deleteEvent(item.id)
                                  }
                                  title="Hapus"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="6"
                            className="empty-table"
                          >
                            Belum ada kegiatan.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {showEventForm && (
                <div className="admin-modal-overlay">
                  <div className="admin-modal">
                    <div className="modal-heading">
                      <h3>
                        {editingEvent
                          ? "Edit Kegiatan"
                          : "Tambah Kegiatan"}
                      </h3>

                      <button
                        onClick={() => setShowEventForm(false)}
                        className="modal-close"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={saveEvent}>
                      <div className="admin-form-group">
                        <label>Nama Kegiatan</label>
                        <input
                          type="text"
                          value={eventForm.nama_kegiatan}
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              nama_kegiatan: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Tanggal Kegiatan</label>
                        <input
                          type="date"
                          value={eventForm.tanggal_kegiatan}
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              tanggal_kegiatan: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Lokasi</label>
                        <input
                          type="text"
                          value={eventForm.lokasi}
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              lokasi: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Deskripsi</label>
                        <textarea
                          value={eventForm.deskripsi}
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              deskripsi: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Status</label>
                        <select
                          value={eventForm.status}
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              status: e.target.value,
                            })
                          }
                        >
                          <option value="akan_datang">
                            Akan Datang
                          </option>
                          <option value="berlangsung">
                            Berlangsung
                          </option>
                          <option value="selesai">
                            Selesai
                          </option>
                          <option value="dibatalkan">
                            Dibatalkan
                          </option>
                        </select>
                      </div>

                      {eventForm.status === "dibatalkan" && (
                        <div className="admin-form-group">
                          <label>Alasan Pembatalan</label>
                          <textarea
                            value={eventForm.alasan_pembatalan}
                            onChange={(e) =>
                              setEventForm({
                                ...eventForm,
                                alasan_pembatalan: e.target.value,
                              })
                            }
                          />
                        </div>
                      )}

                      <div className="admin-form-group">
                        <label>Foto Kegiatan</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setEventForm({
                              ...eventForm,
                              foto_kegiatan:
                                e.target.files[0] || null,
                            })
                          }
                        />
                      </div>

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="admin-secondary-button"
                          onClick={() => setShowEventForm(false)}
                        >
                          Batal
                        </button>

                        <button
                          type="submit"
                          className="admin-primary-button"
                          disabled={savingEvent}
                        >
                          <Save size={17} />
                          {savingEvent
                            ? "Menyimpan..."
                            : "Simpan"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PENGUMUMAN */}
          {activeMenu === "Pengumuman" && (
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h3>Kelola Pengumuman</h3>
                  <p>
                    Kelola informasi dan pengumuman untuk anggota.
                  </p>
                </div>

                <button
                  className="admin-primary-button"
                  onClick={() => {
                    setAnnouncementForm({
                      ...emptyAnnouncementForm,
                    });
                    setEditingAnnouncement(null);
                    setShowAnnouncementForm(true);
                  }}
                >
                  <Plus size={17} />
                  Tambah Pengumuman
                </button>
              </div>

              {announcementMessage && (
                <p className="module-message">
                  {announcementMessage}
                </p>
              )}

              {announcementLoading ? (
                <p className="module-note">
                  Memuat pengumuman...
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Judul</th>
                        <th>Kategori</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {announcements.length > 0 ? (
                        announcements.map((item, index) => (
                          <tr key={item.id}>
                            <td>{index + 1}</td>
                            <td>{item.judul}</td>
                            <td>{item.kategori}</td>
                            <td>{item.status}</td>

                            <td>
                              <div className="table-actions">
                                <button
                                  className="action-edit"
                                  onClick={() =>
                                    editAnnouncement(item)
                                  }
                                  title="Edit"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  className="action-delete"
                                  onClick={() =>
                                    deleteAnnouncement(item.id)
                                  }
                                  title="Hapus"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="5"
                            className="empty-table"
                          >
                            Belum ada pengumuman.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {showAnnouncementForm && (
                <div className="admin-modal-overlay">
                  <div className="admin-modal">
                    <div className="modal-heading">
                      <h3>
                        {editingAnnouncement
                          ? "Edit Pengumuman"
                          : "Tambah Pengumuman"}
                      </h3>

                      <button
                        onClick={() =>
                          setShowAnnouncementForm(false)
                        }
                        className="modal-close"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={saveAnnouncement}>
                      <div className="admin-form-group">
                        <label>Judul Pengumuman</label>
                        <input
                          type="text"
                          value={announcementForm.judul}
                          onChange={(e) =>
                            setAnnouncementForm({
                              ...announcementForm,
                              judul: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Isi Pengumuman</label>
                        <textarea
                          value={announcementForm.isi_pengumuman}
                          onChange={(e) =>
                            setAnnouncementForm({
                              ...announcementForm,
                              isi_pengumuman: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Kategori</label>
                        <select
                          value={announcementForm.kategori}
                          onChange={(e) =>
                            setAnnouncementForm({
                              ...announcementForm,
                              kategori: e.target.value,
                            })
                          }
                        >
                          <option value="pendaftaran">
                            Pendaftaran
                          </option>
                          <option value="seleksi">
                            Seleksi
                          </option>
                          <option value="kegiatan">
                            Kegiatan
                          </option>
                          <option value="informasi">
                            Informasi
                          </option>
                        </select>
                      </div>

                      <div className="admin-form-group">
                        <label>Status</label>
                        <select
                          value={announcementForm.status}
                          onChange={(e) =>
                            setAnnouncementForm({
                              ...announcementForm,
                              status: e.target.value,
                            })
                          }
                        >
                          <option value="draft">Draft</option>
                          <option value="diterbitkan">
                            Diterbitkan
                          </option>
                        </select>
                      </div>

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="admin-secondary-button"
                          onClick={() =>
                            setShowAnnouncementForm(false)
                          }
                        >
                          Batal
                        </button>

                        <button
                          type="submit"
                          className="admin-primary-button"
                          disabled={savingAnnouncement}
                        >
                          <Save size={17} />
                          {savingAnnouncement
                            ? "Menyimpan..."
                            : "Simpan"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* KELOLA GALERI */}
          {activeMenu === "Kelola Galeri" && (
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h3>Kelola Galeri</h3>
                  <p>
                    Unggah dan kelola foto kegiatan WACANA Adventure.
                  </p>
                </div>

                <label className="admin-primary-button upload-button">
                  <Upload size={17} />
                  {uploadingPhotos
                    ? "Mengunggah..."
                    : "Unggah Foto"}

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhotos}
                  />
                </label>
              </div>

              {galleryMessage && (
                <p className="module-message error">
                  {galleryMessage}
                </p>
              )}

              {galleryLoading ? (
                <p className="module-note">
                  Memuat galeri...
                </p>
              ) : photos.length > 0 ? (
                <div className="admin-gallery-grid">
                  {photos.map((photo) => (
                    <div
                      className="admin-gallery-item"
                      key={photo.id}
                    >
                      <img
                        src={getUploadUrl(photo.nama_file)}
                        alt="Foto galeri WACANA"
                      />

                      <div className="admin-gallery-overlay">
                        <button
                          className="action-delete"
                          onClick={() => deletePhoto(photo.id)}
                          title="Hapus foto"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="admin-gallery-info">
                        <span>{photo.nama_file}</span>

                        <small>
                          {photo.tanggal_upload
                            ? new Date(
                                photo.tanggal_upload
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="admin-empty-state">
                  <Images size={45} />
                  <h3>Belum Ada Foto</h3>
                  <p>
                    Silakan unggah foto kegiatan WACANA Adventure.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PENGATURAN SUPER ADMIN */}
          {isSuperAdmin && activeMenu === "Pengaturan" && (
            <div className="admin-panel">
              <h3>Pengaturan Akun Super Admin</h3>
              <p>Kelola informasi akun utama WACANA.</p>

              <div className="settings-profile">
                <div className="settings-avatar">
                  {(adminProfile.nama_admin || "A")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <strong>{adminProfile.nama_admin}</strong>
                  <span>{adminProfile.username}</span>
                  <small>Super Admin</small>
                </div>
              </div>

              <form onSubmit={saveAdminProfile}>
                <div className="admin-form-group">
                  <label>Nama Admin</label>
                  <input
                    type="text"
                    value={adminProfile.nama_admin}
                    onChange={(e) =>
                      setAdminProfile({
                        ...adminProfile,
                        nama_admin: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Username</label>
                  <input
                    type="text"
                    value={adminProfile.username}
                    onChange={(e) =>
                      setAdminProfile({
                        ...adminProfile,
                        username: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Password Lama</label>
                  <input
                    type="password"
                    value={passwordLama}
                    onChange={(e) =>
                      setPasswordLama(e.target.value)
                    }
                    placeholder="Masukkan password lama"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Password Baru</label>
                  <input
                    type="password"
                    value={passwordBaru}
                    onChange={(e) =>
                      setPasswordBaru(e.target.value)
                    }
                    placeholder="Kosongkan jika tidak ingin mengganti password"
                  />
                </div>

                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={savingProfile}
                >
                  <Save size={17} />
                  {savingProfile
                    ? "Menyimpan..."
                    : "Simpan Perubahan"}
                </button>
              </form>
            </div>
          )}

          {/* MANAJEMEN ADMIN */}
          {isSuperAdmin && activeMenu === "Manajemen Admin" && (
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h3>Manajemen Admin</h3>
                  <p>
                    Tambah, ubah, dan hapus akun admin WACANA.
                  </p>
                </div>
              </div>

              <form onSubmit={saveNewAdmin}>
                <h4>Tambah Admin Baru</h4>

                <div className="admin-form-group">
                  <label>Nama Admin</label>
                  <input
                    type="text"
                    value={adminForm.nama_admin}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        nama_admin: e.target.value,
                      })
                    }
                    placeholder="Masukkan nama admin"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Username</label>
                  <input
                    type="text"
                    value={adminForm.username}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        username: e.target.value,
                      })
                    }
                    placeholder="Masukkan username"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    value={adminForm.password}
                    onChange={(e) =>
                      setAdminForm({
                        ...adminForm,
                        password: e.target.value,
                      })
                    }
                    placeholder="Minimal 8 karakter"
                    minLength={8}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={savingAdmin}
                >
                  <Plus size={17} />
                  {savingAdmin
                    ? "Menambahkan..."
                    : "Tambah Admin"}
                </button>
              </form>

              <hr style={{ margin: "30px 0" }} />

              <h4>Daftar Admin WACANA</h4>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Nama Admin</th>
                      <th>Username</th>
                      <th>Role</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {adminList.length > 0 ? (
                      adminList.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>{item.nama_admin}</td>
                          <td>{item.username}</td>
                          <td>Admin</td>

                          <td>
                            <div className="table-actions">
                              <button
                                className="action-edit"
                                title="Edit admin"
                                onClick={() => {
                                  setEditingAdmin({
                                    id: item.id,
                                    nama_admin: item.nama_admin,
                                    username: item.username,
                                  });

                                  setPasswordAdminBaru("");
                                }}
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                className="action-delete"
                                title="Hapus admin"
                                onClick={() =>
                                  deleteAdmin(
                                    item.id,
                                    item.nama_admin
                                  )
                                }
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="5"
                          className="empty-table"
                        >
                          Belum ada admin.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* MODAL EDIT ADMIN */}
              {editingAdmin && (
                <div className="admin-modal-overlay">
                  <div className="admin-modal">
                    <div className="modal-heading">
                      <h3>Edit Akun Admin</h3>

                      <button
                        className="modal-close"
                        onClick={() => setEditingAdmin(null)}
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={updateAdmin}>
                      <div className="admin-form-group">
                        <label>Nama Admin</label>
                        <input
                          type="text"
                          value={editingAdmin.nama_admin}
                          onChange={(e) =>
                            setEditingAdmin({
                              ...editingAdmin,
                              nama_admin: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Username</label>
                        <input
                          type="text"
                          value={editingAdmin.username}
                          onChange={(e) =>
                            setEditingAdmin({
                              ...editingAdmin,
                              username: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="admin-form-group">
                        <label>Password Baru</label>
                        <input
                          type="password"
                          value={passwordAdminBaru}
                          onChange={(e) =>
                            setPasswordAdminBaru(e.target.value)
                          }
                          placeholder="Kosongkan jika tidak ingin mengganti password"
                        />
                      </div>

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="admin-secondary-button"
                          onClick={() => setEditingAdmin(null)}
                        >
                          Batal
                        </button>

                        <button
                          type="submit"
                          className="admin-primary-button"
                          disabled={savingAdmin}
                        >
                          <Save size={17} />
                          {savingAdmin
                            ? "Menyimpan..."
                            : "Simpan Perubahan"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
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
