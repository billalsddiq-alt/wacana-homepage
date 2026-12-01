
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import db from "./db.js";

const app = express();

app.use(cors());
app.use(express.json());

/* ==========================================
   KONFIGURASI UPLOAD FOTO
========================================== */

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    cb(null, uniqueName + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("File harus berupa gambar"));
    }
  },
});

app.use("/uploads", express.static("uploads"));

/* ==========================================
   HALAMAN UTAMA DAN TES DATABASE
========================================== */

app.get("/", (req, res) => {
  res.send("Backend WACANA Adventure berjalan!");
});

app.get("/test-db", async (req, res) => {
  try {
    const result = await db.query("SELECT NOW()");

    res.json({
      message: "Database PostgreSQL berhasil terhubung!",
      waktu: result.rows[0].now,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Koneksi database gagal",
    });
  }
});

/* ==========================================
   PENDAFTARAN ANGGOTA
========================================== */

// Menambahkan pendaftaran anggota
app.post("/pendaftaran", upload.single("foto_kegiatan"), async (req, res) => {
  try {
    const {
      nama,
      umur,
      jenis_kelamin,
      no_telepon,
      status,
      pengalaman_mendaki,
      riwayat_penyakit,
      keterangan_penyakit,
    } = req.body;

    if (
      !nama ||
      !umur ||
      !jenis_kelamin ||
      !no_telepon ||
      !status ||
      !pengalaman_mendaki ||
      !riwayat_penyakit
    ) {
      return res.status(400).json({
        message: "Mohon lengkapi seluruh data pendaftaran.",
      });
    }

    const fotoKegiatan = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const result = await db.query(
      `INSERT INTO pendaftaran
      (
        nama,
        umur,
        jenis_kelamin,
        no_telepon,
        status,
        pengalaman_mendaki,
        foto_kegiatan,
        riwayat_penyakit,
        keterangan_penyakit
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *`,
      [
        nama,
        Number(umur),
        jenis_kelamin,
        no_telepon,
        status,
        pengalaman_mendaki,
        fotoKegiatan,
        riwayat_penyakit,
        keterangan_penyakit || null,
      ]
    );

    res.status(201).json({
      message: "Pendaftaran berhasil disimpan!",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menyimpan pendaftaran:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat menyimpan pendaftaran.",
    });
  }
});

// Mengambil semua data pendaftar untuk admin
app.get("/pendaftaran", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM pendaftaran ORDER BY tanggal_daftar DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Gagal mengambil data pendaftar:", error);

    res.status(500).json({
      message: "Gagal mengambil data pendaftar",
    });
  }
});

// Mengubah status seleksi pendaftar
app.put("/pendaftaran/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status_seleksi } = req.body;

    if (!["menunggu", "diterima", "ditolak"].includes(status_seleksi)) {
      return res.status(400).json({
        message: "Status seleksi tidak valid",
      });
    }

    const result = await db.query(
      `UPDATE pendaftaran
       SET status_seleksi = $1
       WHERE id = $2
       RETURNING *`,
      [status_seleksi, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Data pendaftar tidak ditemukan",
      });
    }

    res.json({
      message: "Status seleksi berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengubah status seleksi:", error);

    res.status(500).json({
      message: "Gagal mengubah status seleksi",
    });
  }
});

// Menghapus data pendaftar
app.delete("/pendaftaran/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM pendaftaran
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Data pendaftar tidak ditemukan",
      });
    }

    res.json({
      message: "Data pendaftar berhasil dihapus",
    });
  } catch (error) {
    console.error("Gagal menghapus data pendaftar:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat menghapus data pendaftar",
    });
  }
});

/* ==========================================
   CEK HASIL SELEKSI CALON ANGGOTA
========================================== */

app.post("/cek-status", async (req, res) => {
  try {
    const { nama, no_telepon } = req.body;

    if (
      typeof nama !== "string" ||
      typeof no_telepon !== "string" ||
      !nama.trim() ||
      !no_telepon.trim()
    ) {
      return res.status(400).json({
        message: "Nama lengkap dan nomor HP wajib diisi.",
      });
    }

    // Memastikan pengumuman seleksi sudah diterbitkan
    const pengumuman = await db.query(
      `SELECT id
       FROM pengumuman
       WHERE kategori = 'seleksi'
       AND status = 'diterbitkan'
       LIMIT 1`
    );

    if (pengumuman.rows.length === 0) {
      return res.status(403).json({
        message: "Hasil seleksi belum diumumkan.",
      });
    }

    // Mencocokkan nama dan nomor HP
    const result = await db.query(
      `SELECT nama, status_seleksi
       FROM pendaftaran
       WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))
       AND REGEXP_REPLACE(no_telepon, '[^0-9]', '', 'g')
           = REGEXP_REPLACE($2, '[^0-9]', '', 'g')
       ORDER BY tanggal_daftar DESC
       LIMIT 1`,
      [nama.trim(), no_telepon.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Data pendaftaran tidak ditemukan. Periksa kembali nama dan nomor HP.",
      });
    }

    res.json({
      message: "Hasil seleksi berhasil ditemukan.",
      data: {
        nama: result.rows[0].nama,
        status_seleksi: result.rows[0].status_seleksi,
      },
    });
  } catch (error) {
    console.error("Gagal mengecek hasil seleksi:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat mengecek hasil seleksi.",
    });
  }
});

/* ==========================================
   KELOLA KEGIATAN UKM
========================================== */

// Status kegiatan yang diperbolehkan
const statusKegiatan = [
  "akan_datang",
  "berlangsung",
  "selesai",
  "dibatalkan",
];

// Mengambil seluruh kegiatan
app.get("/kegiatan", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM kegiatan
       ORDER BY tanggal_kegiatan ASC, tanggal_dibuat DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Gagal mengambil data kegiatan:", error);

    res.status(500).json({
      message: "Gagal mengambil data kegiatan",
    });
  }
});

// Menambahkan kegiatan baru
app.post("/kegiatan", upload.single("foto_kegiatan"), async (req, res) => {
  try {
    const {
      nama_kegiatan,
      deskripsi,
      tanggal_kegiatan,
      lokasi,
      status,
      alasan_pembatalan,
    } = req.body;

    if (!nama_kegiatan || !tanggal_kegiatan || !lokasi) {
      return res.status(400).json({
        message: "Nama kegiatan, tanggal, dan lokasi wajib diisi.",
      });
    }

    const statusBaru = status || "akan_datang";

    if (!statusKegiatan.includes(statusBaru)) {
      return res.status(400).json({
        message: "Status kegiatan tidak valid.",
      });
    }

    const fotoKegiatan = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const result = await db.query(
      `INSERT INTO kegiatan
       (
         nama_kegiatan,
         deskripsi,
         tanggal_kegiatan,
         lokasi,
         foto_kegiatan,
         status,
         alasan_pembatalan
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        nama_kegiatan.trim(),
        deskripsi || null,
        tanggal_kegiatan,
        lokasi.trim(),
        fotoKegiatan,
        statusBaru,
        statusBaru === "dibatalkan"
          ? alasan_pembatalan || null
          : null,
      ]
    );

    res.status(201).json({
      message: "Kegiatan berhasil ditambahkan.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menambahkan kegiatan:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat menambahkan kegiatan.",
    });
  }
});

// Mengedit kegiatan
app.put("/kegiatan/:id", upload.single("foto_kegiatan"), async (req, res) => {
  try {
    const { id } = req.params;

    const {
      nama_kegiatan,
      deskripsi,
      tanggal_kegiatan,
      lokasi,
      status,
      alasan_pembatalan,
    } = req.body;

    if (!nama_kegiatan || !tanggal_kegiatan || !lokasi) {
      return res.status(400).json({
        message: "Nama kegiatan, tanggal, dan lokasi wajib diisi.",
      });
    }

    if (!statusKegiatan.includes(status)) {
      return res.status(400).json({
        message: "Status kegiatan tidak valid.",
      });
    }

    const fotoBaru = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const result = await db.query(
      `UPDATE kegiatan
       SET nama_kegiatan = $1,
           deskripsi = $2,
           tanggal_kegiatan = $3,
           lokasi = $4,
           foto_kegiatan = COALESCE($5, foto_kegiatan),
           status = $6,
           alasan_pembatalan = $7
       WHERE id = $8
       RETURNING *`,
      [
        nama_kegiatan.trim(),
        deskripsi || null,
        tanggal_kegiatan,
        lokasi.trim(),
        fotoBaru,
        status,
        status === "dibatalkan"
          ? alasan_pembatalan || null
          : null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Kegiatan tidak ditemukan.",
      });
    }

    res.json({
      message: "Kegiatan berhasil diperbarui.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengedit kegiatan:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat mengedit kegiatan.",
    });
  }
});

// Menghapus kegiatan
app.delete("/kegiatan/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM kegiatan
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Kegiatan tidak ditemukan.",
      });
    }

    res.json({
      message: "Kegiatan berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus kegiatan:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat menghapus kegiatan.",
    });
  }
});

/* ==========================================
   PENGUMUMAN
========================================== */

// Mengambil pengumuman yang sudah diterbitkan
app.get("/pengumuman", async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        id,
        judul,
        isi_pengumuman,
        kategori,
        tanggal_terbit
      FROM pengumuman
      WHERE status = 'diterbitkan'
      ORDER BY tanggal_terbit DESC NULLS LAST
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Gagal mengambil pengumuman:", error);

    res.status(500).json({
      message: "Gagal mengambil data pengumuman",
    });
  }
});

// Mengambil semua pengumuman untuk admin
app.get("/admin/pengumuman", async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        id,
        judul,
        isi_pengumuman,
        kategori,
        status,
        tanggal_terbit,
        tanggal_dibuat
      FROM pengumuman
      ORDER BY tanggal_dibuat DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Gagal mengambil semua pengumuman:", error);

    res.status(500).json({
      message: "Gagal mengambil data pengumuman",
    });
  }
});

// Menambahkan pengumuman baru
app.post("/pengumuman", async (req, res) => {
  try {
    const { judul, isi_pengumuman, kategori, status } = req.body;

    if (!judul || !isi_pengumuman || !kategori) {
      return res.status(400).json({
        message: "Judul, isi, dan kategori wajib diisi",
      });
    }

    if (!["pendaftaran", "seleksi", "kegiatan", "informasi"].includes(kategori)) {
      return res.status(400).json({
        message: "Kategori tidak valid",
      });
    }

    const statusPengumuman = status || "draft";

    if (!["draft", "diterbitkan"].includes(statusPengumuman)) {
      return res.status(400).json({
        message: "Status tidak valid",
      });
    }

    const result = await db.query(
      `INSERT INTO pengumuman
       (judul, isi_pengumuman, kategori, status, tanggal_terbit)
       VALUES (
         $1, $2, $3, $4,
         CASE
           WHEN $4::varchar = 'diterbitkan'
           THEN CURRENT_TIMESTAMP
           ELSE NULL
         END
       )
       RETURNING *`,
      [judul, isi_pengumuman, kategori, statusPengumuman]
    );

    res.status(201).json({
      message: "Pengumuman berhasil disimpan",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal menyimpan pengumuman:", error);

    res.status(500).json({
      message: "Gagal menyimpan pengumuman",
    });
  }
});

// Mengedit pengumuman
app.put("/pengumuman/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { judul, isi_pengumuman, kategori, status } = req.body;

    if (!judul || !isi_pengumuman || !kategori || !status) {
      return res.status(400).json({
        message: "Semua data pengumuman wajib diisi",
      });
    }

    if (!["pendaftaran", "seleksi", "kegiatan", "informasi"].includes(kategori)) {
      return res.status(400).json({
        message: "Kategori tidak valid",
      });
    }

    if (!["draft", "diterbitkan"].includes(status)) {
      return res.status(400).json({
        message: "Status tidak valid",
      });
    }

    const result = await db.query(
      `UPDATE pengumuman
       SET judul = $1,
           isi_pengumuman = $2,
           kategori = $3,
           status = $4,
           tanggal_terbit = CASE
             WHEN $4::varchar = 'diterbitkan'
             THEN COALESCE(tanggal_terbit, CURRENT_TIMESTAMP)
             ELSE NULL
           END
       WHERE id = $5
       RETURNING *`,
      [judul, isi_pengumuman, kategori, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Pengumuman tidak ditemukan",
      });
    }

    res.json({
      message: "Pengumuman berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Gagal mengedit pengumuman:", error);

    res.status(500).json({
      message: "Gagal mengedit pengumuman",
    });
  }
});

// Menghapus pengumuman
app.delete("/pengumuman/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      "DELETE FROM pengumuman WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Pengumuman tidak ditemukan",
      });
    }

    res.json({
      message: "Pengumuman berhasil dihapus",
    });
  } catch (error) {
    console.error("Gagal menghapus pengumuman:", error);

    res.status(500).json({
      message: "Gagal menghapus pengumuman",
    });
  }
});

/* ==========================================
   MENJALANKAN SERVER
========================================== */

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
