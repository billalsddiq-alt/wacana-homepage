
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcryptjs";
import db from "./db.js";

const app = express();
const PgSession = connectPgSimple(session);

/* ==========================================
   KONFIGURASI APLIKASI DAN SESSION
========================================== */

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET belum diatur di file .env");
}

app.use(
  session({
    store: new PgSession({
      pool: db,
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

/* ==========================================
   MIDDLEWARE KEAMANAN ADMIN
========================================== */

// Memeriksa apakah admin sudah login dan akunnya masih ada
async function requireAdmin(req, res, next) {
  try {
    if (!req.session.admin) {
      return res.status(401).json({
        message: "Silakan login sebagai admin terlebih dahulu.",
      });
    }

    const result = await db.query(
      `SELECT id, nama_admin, username, role
       FROM admin
       WHERE id = $1`,
      [req.session.admin.id]
    );

    if (result.rows.length === 0) {
      return req.session.destroy(() => {
        res.status(401).json({
          message: "Akun admin tidak ditemukan. Silakan login kembali.",
        });
      });
    }

    // Memperbarui data session dari database
    req.session.admin = result.rows[0];

    next();
  } catch (error) {
    console.error("Gagal memeriksa akses admin:", error);

    res.status(500).json({
      message: "Gagal memeriksa hak akses admin.",
    });
  }
}

// Khusus Super Admin
function requireSuperAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.status(401).json({
      message: "Silakan login terlebih dahulu.",
    });
  }

  if (req.session.admin.role !== "admin_utama") {
    return res.status(403).json({
      message: "Akses ditolak. Fitur ini hanya untuk Super Admin.",
    });
  }

  next();
}

/* ==========================================
   AUTENTIKASI ADMIN
========================================== */

// Login admin
app.post("/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Username dan password wajib diisi.",
      });
    }

    const result = await db.query(
      `SELECT id, nama_admin, username, password, role
       FROM admin
       WHERE username = $1
       LIMIT 1`,
      [username.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Username atau password salah.",
      });
    }

    const admin = result.rows[0];

    const isHashed = /^\$2[aby]\$/.test(admin.password);

    let passwordValid = false;

    if (isHashed) {
      passwordValid = await bcrypt.compare(
        password,
        admin.password
      );
    } else {
      // Migrasi password lama menjadi bcrypt
      passwordValid = password === admin.password;

      if (passwordValid) {
        const hashedPassword = await bcrypt.hash(password, 12);

        await db.query(
          `UPDATE admin
           SET password = $1
           WHERE id = $2`,
          [hashedPassword, admin.id]
        );
      }
    }

    if (!passwordValid) {
      return res.status(401).json({
        message: "Username atau password salah.",
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        console.error("Gagal membuat session:", error);

        return res.status(500).json({
          message: "Gagal membuat session login.",
        });
      }

      req.session.admin = {
        id: admin.id,
        nama_admin: admin.nama_admin,
        username: admin.username,
        role: admin.role,
      };

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Gagal menyimpan session:", saveError);

          return res.status(500).json({
            message: "Gagal menyimpan session login.",
          });
        }

        res.json({
          message: "Login berhasil.",
          admin: req.session.admin,
        });
      });
    });
  } catch (error) {
    console.error("Gagal login admin:", error);

    res.status(500).json({
      message: "Terjadi kesalahan saat login.",
    });
  }
});

// Memeriksa session login
app.get("/auth/me", requireAdmin, (req, res) => {
  res.json({
    authenticated: true,
    admin: req.session.admin,
  });
});

// Logout admin
app.post("/auth/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Gagal logout:", error);

      return res.status(500).json({
        message: "Gagal logout.",
      });
    }

    res.clearCookie("connect.sid", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });

    res.json({
      message: "Logout berhasil.",
    });
  });
});

/* ==========================================
   PENGATURAN PROFIL SUPER ADMIN
========================================== */

// Mengambil profil Super Admin
app.get(
  "/admin/profile",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT id, nama_admin, username, role
         FROM admin
         WHERE id = $1
         AND role = 'admin_utama'`,
        [req.session.admin.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "Data Super Admin tidak ditemukan.",
        });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error("Gagal mengambil profil:", error);

      res.status(500).json({
        message: "Gagal mengambil profil Super Admin.",
      });
    }
  }
);

// Mengubah profil dan password Super Admin
app.put(
  "/admin/profile",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const {
        nama_admin,
        username,
        password_lama,
        password_baru,
      } = req.body;

      if (
        typeof nama_admin !== "string" ||
        typeof username !== "string" ||
        !nama_admin.trim() ||
        !username.trim()
      ) {
        return res.status(400).json({
          message: "Nama admin dan username wajib diisi.",
        });
      }

      const adminResult = await db.query(
        `SELECT id, password
         FROM admin
         WHERE id = $1
         AND role = 'admin_utama'`,
        [req.session.admin.id]
      );

      if (adminResult.rows.length === 0) {
        return res.status(404).json({
          message: "Data Super Admin tidak ditemukan.",
        });
      }

      const admin = adminResult.rows[0];

      if (
        typeof password_lama !== "string" ||
        !password_lama
      ) {
        return res.status(400).json({
          message: "Masukkan password lama.",
        });
      }

      const isHashed = /^\$2[aby]\$/.test(admin.password);

      const passwordValid = isHashed
        ? await bcrypt.compare(password_lama, admin.password)
        : password_lama === admin.password;

      if (!passwordValid) {
        return res.status(401).json({
          message: "Password lama tidak sesuai.",
        });
      }

      if (
        password_baru !== undefined &&
        password_baru !== "" &&
        (
          typeof password_baru !== "string" ||
          password_baru.length < 8
        )
      ) {
        return res.status(400).json({
          message: "Password baru minimal 8 karakter.",
        });
      }

      const usernameCheck = await db.query(
        `SELECT id
         FROM admin
         WHERE LOWER(username) = LOWER($1)
         AND id != $2`,
        [username.trim(), admin.id]
      );

      if (usernameCheck.rows.length > 0) {
        return res.status(409).json({
          message: "Username sudah digunakan admin lain.",
        });
      }

      const hashedPassword =
        password_baru && password_baru !== ""
          ? await bcrypt.hash(password_baru, 12)
          : isHashed
            ? admin.password
            : await bcrypt.hash(password_lama, 12);

      const result = await db.query(
        `UPDATE admin
         SET nama_admin = $1,
             username = $2,
             password = $3
         WHERE id = $4
         AND role = 'admin_utama'
         RETURNING id, nama_admin, username, role`,
        [
          nama_admin.trim(),
          username.trim(),
          hashedPassword,
          admin.id,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "Profil Super Admin tidak ditemukan.",
        });
      }

      req.session.admin = result.rows[0];

      req.session.save((error) => {
        if (error) {
          console.error("Gagal menyimpan session:", error);

          return res.status(500).json({
            message: "Gagal memperbarui session.",
          });
        }

        res.json({
          message: "Pengaturan akun berhasil diperbarui.",
          admin: result.rows[0],
        });
      });
    } catch (error) {
      console.error("Gagal memperbarui profil:", error);

      if (error.code === "23505") {
        return res.status(409).json({
          message: "Username sudah digunakan.",
        });
      }

      res.status(500).json({
        message: "Gagal memperbarui pengaturan akun.",
      });
    }
  }
);

/* ==========================================
   MANAJEMEN ADMIN
   KHUSUS SUPER ADMIN
========================================== */

// Mengambil daftar admin
app.get(
  "/admin/manajemen",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT id, nama_admin, username, role, tanggal_dibuat
         FROM admin
         ORDER BY
           CASE WHEN role = 'admin_utama' THEN 0 ELSE 1 END,
           tanggal_dibuat ASC`
      );

      res.json(result.rows);
    } catch (error) {
      console.error("Gagal mengambil daftar admin:", error);

      res.status(500).json({
        message: "Gagal mengambil daftar admin.",
      });
    }
  }
);

// Menambahkan admin baru
app.post(
  "/admin/manajemen",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { nama_admin, username, password } = req.body;

      if (
        typeof nama_admin !== "string" ||
        typeof username !== "string" ||
        typeof password !== "string" ||
        !nama_admin.trim() ||
        !username.trim() ||
        !password
      ) {
        return res.status(400).json({
          message: "Nama admin, username, dan password wajib diisi.",
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          message: "Password minimal 8 karakter.",
        });
      }

      const usernameCheck = await db.query(
        `SELECT id
         FROM admin
         WHERE LOWER(username) = LOWER($1)`,
        [username.trim()]
      );

      if (usernameCheck.rows.length > 0) {
        return res.status(409).json({
          message: "Username sudah digunakan.",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const result = await db.query(
        `INSERT INTO admin
         (nama_admin, username, password, role)
         VALUES ($1, $2, $3, 'admin')
         RETURNING id, nama_admin, username, role, tanggal_dibuat`,
        [
          nama_admin.trim(),
          username.trim(),
          hashedPassword,
        ]
      );

      res.status(201).json({
        message: "Admin baru berhasil ditambahkan.",
        data: result.rows[0],
      });
    } catch (error) {
      console.error("Gagal menambahkan admin:", error);

      if (error.code === "23505") {
        return res.status(409).json({
          message: "Username sudah digunakan.",
        });
      }

      res.status(500).json({
        message: "Gagal menambahkan admin.",
      });
    }
  }
);

// Mengedit akun admin biasa
app.put(
  "/admin/manajemen/:id",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { nama_admin, username, password } = req.body;

      if (
        typeof nama_admin !== "string" ||
        typeof username !== "string" ||
        !nama_admin.trim() ||
        !username.trim()
      ) {
        return res.status(400).json({
          message: "Nama admin dan username wajib diisi.",
        });
      }

      if (
        password !== undefined &&
        password !== "" &&
        (
          typeof password !== "string" ||
          password.length < 8
        )
      ) {
        return res.status(400).json({
          message: "Password baru minimal 8 karakter.",
        });
      }

      const adminCheck = await db.query(
        `SELECT id
         FROM admin
         WHERE id = $1
         AND role = 'admin'`,
        [id]
      );

      if (adminCheck.rows.length === 0) {
        return res.status(404).json({
          message: "Admin tidak ditemukan atau bukan admin biasa.",
        });
      }

      const usernameCheck = await db.query(
        `SELECT id
         FROM admin
         WHERE LOWER(username) = LOWER($1)
         AND id != $2`,
        [username.trim(), id]
      );

      if (usernameCheck.rows.length > 0) {
        return res.status(409).json({
          message: "Username sudah digunakan admin lain.",
        });
      }

      let result;

      if (password && password !== "") {
        const hashedPassword = await bcrypt.hash(password, 12);

        result = await db.query(
          `UPDATE admin
           SET nama_admin = $1,
               username = $2,
               password = $3
           WHERE id = $4
           AND role = 'admin'
           RETURNING id, nama_admin, username, role, tanggal_dibuat`,
          [
            nama_admin.trim(),
            username.trim(),
            hashedPassword,
            id,
          ]
        );
      } else {
        result = await db.query(
          `UPDATE admin
           SET nama_admin = $1,
               username = $2
           WHERE id = $3
           AND role = 'admin'
           RETURNING id, nama_admin, username, role, tanggal_dibuat`,
          [
            nama_admin.trim(),
            username.trim(),
            id,
          ]
        );
      }

      res.json({
        message: "Akun admin berhasil diperbarui.",
        data: result.rows[0],
      });
    } catch (error) {
      console.error("Gagal mengedit admin:", error);

      if (error.code === "23505") {
        return res.status(409).json({
          message: "Username sudah digunakan.",
        });
      }

      res.status(500).json({
        message: "Gagal memperbarui akun admin.",
      });
    }
  }
);

// Menghapus akun admin biasa
app.delete(
  "/admin/manajemen/:id",
  requireAdmin,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (String(id) === String(req.session.admin.id)) {
        return res.status(400).json({
          message: "Tidak dapat menghapus akun sendiri.",
        });
      }

      const result = await db.query(
        `DELETE FROM admin
         WHERE id = $1
         AND role = 'admin'
         RETURNING id, nama_admin, username`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "Admin tidak ditemukan atau tidak dapat dihapus.",
        });
      }

      res.json({
        message: "Akun admin berhasil dihapus.",
        data: result.rows[0],
      });
    } catch (error) {
      console.error("Gagal menghapus admin:", error);

      res.status(500).json({
        message: "Gagal menghapus akun admin.",
      });
    }
  }
);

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
  limits: { fileSize: 30 * 1024 * 1024 },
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

// Menambahkan pendaftaran anggota (PUBLIK)
app.post(
  "/pendaftaran",
  upload.single("foto_kegiatan"),
  async (req, res) => {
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
  }
);

// Mengambil semua data pendaftar (ADMIN)
app.get("/pendaftaran", requireAdmin, async (req, res) => {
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

// Mengubah status seleksi (ADMIN)
app.put("/pendaftaran/:id/status", requireAdmin, async (req, res) => {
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

// Menghapus data pendaftar (ADMIN)
app.delete("/pendaftaran/:id", requireAdmin, async (req, res) => {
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
   CEK HASIL SELEKSI (PUBLIK)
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

const statusKegiatan = [
  "akan_datang",
  "berlangsung",
  "selesai",
  "dibatalkan",
];

// Mengambil seluruh kegiatan (PUBLIK)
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

// Menambahkan kegiatan baru (ADMIN)
app.post(
  "/kegiatan",
  requireAdmin,
  upload.single("foto_kegiatan"),
  async (req, res) => {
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
  }
);

// Mengedit kegiatan (ADMIN)
app.put(
  "/kegiatan/:id",
  requireAdmin,
  upload.single("foto_kegiatan"),
  async (req, res) => {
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
  }
);

// Menghapus kegiatan (ADMIN)
app.delete("/kegiatan/:id", requireAdmin, async (req, res) => {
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

// Mengambil pengumuman yang sudah diterbitkan (PUBLIK)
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
app.get("/admin/pengumuman", requireAdmin, async (req, res) => {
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
app.post("/pengumuman", requireAdmin, async (req, res) => {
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
app.put("/pengumuman/:id", requireAdmin, async (req, res) => {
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
app.delete("/pengumuman/:id", requireAdmin, async (req, res) => {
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
   KELOLA GALERI
========================================== */

// Mengambil semua foto galeri (PUBLIK)
app.get("/galeri", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, nama_file, tanggal_upload
       FROM galeri
       ORDER BY tanggal_upload DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Gagal mengambil foto galeri:", error);

    res.status(500).json({
      message: "Gagal mengambil data galeri.",
    });
  }
});

// Mengunggah foto galeri (ADMIN)
app.post(
  "/galeri",
  requireAdmin,
  upload.single("foto_galeri"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Pilih foto terlebih dahulu.",
        });
      }

      const namaFile = `/uploads/${req.file.filename}`;

      const result = await db.query(
        `INSERT INTO galeri (nama_file)
         VALUES ($1)
         RETURNING id, nama_file, tanggal_upload`,
        [namaFile]
      );

      res.status(201).json({
        message: "Foto berhasil diunggah.",
        data: result.rows[0],
      });
    } catch (error) {
      if (req.file) {
        await fs.unlink(req.file.path).catch(() => {});
      }

      console.error("Gagal mengunggah foto galeri:", error);

      res.status(500).json({
        message: "Gagal menyimpan foto galeri.",
      });
    }
  }
);

// Menghapus foto galeri
app.delete("/galeri/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `DELETE FROM galeri
       WHERE id = $1
       RETURNING nama_file`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Foto galeri tidak ditemukan.",
      });
    }

    const namaFile = path.basename(result.rows[0].nama_file);

    await fs.unlink(path.join("uploads", namaFile)).catch((error) => {
      if (error.code !== "ENOENT") {
        console.error("Gagal menghapus file foto:", error);
      }
    });

    res.json({
      message: "Foto galeri berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus foto galeri:", error);

    res.status(500).json({
      message: "Gagal menghapus foto galeri.",
    });
  }
});


/* ==========================================
   INTEGRASI WHATSAPP FONNTE
========================================== */

// Mengirim satu pesan WhatsApp (ADMIN)
app.post("/admin/whatsapp/kirim", requireAdmin, async (req, res) => {
  let riwayatId = null;

  try {
    const { target, message, jenis_pesan, pendaftar_id } = req.body;

    if (
      typeof target !== "string" ||
      typeof message !== "string" ||
      !target.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        message: "Nomor tujuan dan pesan wajib diisi.",
      });
    }

    if (message.length > 60000) {
      return res.status(400).json({
        message: "Pesan terlalu panjang.",
      });
    }

    // Normalisasi nomor Indonesia
    let nomor = target.replace(/[\s\-()]/g, "");

    if (nomor.startsWith("+")) {
      nomor = nomor.slice(1);
    }

    if (nomor.startsWith("0")) {
      nomor = "62" + nomor.slice(1);
    }

    if (!/^62[0-9]{8,13}$/.test(nomor)) {
      return res.status(400).json({
        message: "Format nomor WhatsApp tidak valid.",
      });
    }

    const token = process.env.FONNTE_TOKEN;

    if (!token) {
      return res.status(500).json({
        message: "FONNTE_TOKEN belum diatur di file .env.",
      });
    }

    const jenisPesan = jenis_pesan || "informasi";

    // Simpan riwayat sebelum mengirim
    const riwayat = await db.query(
      `INSERT INTO riwayat_whatsapp
       (
         pendaftar_id,
         nomor_tujuan,
         jenis_pesan,
         isi_pesan,
         status_pengiriman,
         dikirim_oleh
       )
       VALUES ($1, $2, $3, $4, 'menunggu', $5)
       RETURNING id`,
      [
        pendaftar_id || null,
        nomor,
        jenisPesan,
        message.trim(),
        req.session.admin.id,
      ]
    );

    riwayatId = riwayat.rows[0].id;

    // Kirim ke Fonnte
    const formData = new URLSearchParams();
    formData.append("target", nomor);
    formData.append("message", message.trim());
    formData.append("countryCode", "0");

    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
      signal: AbortSignal.timeout(20000),
    });

    const hasil = await response.json();

    const berhasilMasukAntrean =
      response.ok && hasil.status === true;

    
await db.query(
  `UPDATE riwayat_whatsapp
   SET status_pengiriman = $1,
       respons_provider = $2,
       tanggal_dikirim = CASE
         WHEN $1::varchar = 'diproses' THEN CURRENT_TIMESTAMP
         ELSE NULL
       END
   WHERE id = $3`,
  [
    berhasilMasukAntrean ? "diproses" : "gagal",
    JSON.stringify(hasil),
    riwayatId,
  ]
);


    if (!berhasilMasukAntrean) {
      return res.status(502).json({
        message: "Fonnte gagal menerima pesan.",
        detail: hasil.reason || hasil.detail || "Pengiriman gagal.",
      });
    }

    res.json({
      message: "Pesan berhasil masuk antrean Fonnte.",
      status_pengiriman: "diproses",
      riwayat_id: riwayatId,
    });
  } catch (error) {
    console.error("Gagal mengirim WhatsApp:", error);

    if (riwayatId !== null) {
      await db.query(
        `UPDATE riwayat_whatsapp
         SET status_pengiriman = 'gagal'
         WHERE id = $1`,
        [riwayatId]
      ).catch((dbError) => {
        console.error("Gagal memperbarui riwayat:", dbError);
      });
    }

    res.status(500).json({
      message: "Terjadi kesalahan saat mengirim pesan WhatsApp.",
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
