const express = require("express");
const cors = require("cors");
const http = require("http");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { Server } = require("socket.io");
const { db, initDatabase } = require("./database");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = 5000;

// For this local prototype, generate a temporary secret if
// JWT_SECRET has not been configured in the environment.
const JWT_SECRET =
    process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");

// Middleware
app.use(cors());
app.use(express.json());

// ==============================
// FILE UPLOAD CONFIGURATION
// ==============================

const uploadFolder = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },

    filename: (req, file, cb) => {
        const safeName = path.basename(file.originalname)
            .replace(/[^a-zA-Z0-9._-]/g, "_");

        cb(null, Date.now() + "-" + safeName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            ".pdf", ".txt", ".doc", ".docx",
            ".png", ".jpg", ".jpeg"
        ];

        const extension =
            path.extname(file.originalname).toLowerCase();

        if (allowedTypes.includes(extension)) {
            cb(null, true);
        } else {
            cb(new Error("File type not allowed"));
        }
    }
});

// ==============================
// SERVE FRONTEND
// ==============================

app.use(express.static(path.join(__dirname, "..", "frontend")));

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "..", "frontend", "index.html")
    );
});

// ==============================
// HEALTH CHECK
// ==============================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "SyncSphere server is running!"
    });
});

// ==============================
// USER REGISTRATION
// ==============================

app.post("/api/register", async (req, res) => {
    try {
        const username =
            typeof req.body.username === "string"
                ? req.body.username.trim()
                : "";

        const email =
            typeof req.body.email === "string"
                ? req.body.email.trim().toLowerCase()
                : "";

        const password =
            typeof req.body.password === "string"
                ? req.body.password
                : "";

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all fields."
            });
        }

        if (username.length < 3 || username.length > 30) {
            return res.status(400).json({
                success: false,
                message: "Username must be 3 to 30 characters."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and no more than 72 bytes."
            });
        }

        db.get(
            "SELECT id FROM users WHERE email = ?",
            [email],
            async (err, existingUser) => {
                if (err) {
                    console.error(err.message);
                    return res.status(500).json({
                        success: false,
                        message: "Database error."
                    });
                }

                if (existingUser) {
                    return res.status(409).json({
                        success: false,
                        message: "This email is already registered."
                    });
                }

                try {
                    const hashedPassword =
                        await bcrypt.hash(password, 10);

                    db.run(
                        `INSERT INTO users (username, email, password)
                         VALUES (?, ?, ?)`,
                        [username, email, hashedPassword],
                        function (insertError) {
                            if (insertError) {
                                console.error(insertError.message);

                                return res.status(500).json({
                                    success: false,
                                    message: "Registration failed."
                                });
                            }

                            return res.status(201).json({
                                success: true,
                                message: "Registration successful! Please login."
                            });
                        }
                    );
                } catch (hashError) {
                    console.error(hashError.message);

                    return res.status(500).json({
                        success: false,
                        message: "Could not secure your password."
                    });
                }
            }
        );
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Server error during registration."
        });
    }
});

// ==============================
// USER LOGIN
// ==============================

app.post("/api/login", (req, res) => {
    const email =
        typeof req.body.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";

    const password =
        typeof req.body.password === "string"
            ? req.body.password
            : "";

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Please enter email and password."
        });
    }

    db.get(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, user) => {
            if (err) {
                console.error(err.message);

                return res.status(500).json({
                    success: false,
                    message: "Database error."
                });
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            try {
                const passwordMatches =
                    await bcrypt.compare(password, user.password);

                if (!passwordMatches) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email or password."
                    });
                }

                const token = jwt.sign(
                    {
                        id: user.id,
                        username: user.username,
                        email: user.email
                    },
                    JWT_SECRET,
                    { expiresIn: "1h" }
                );

                return res.json({
                    success: true,
                    message: "Login successful!",
                    token: token,
                    user: {
                        id: user.id,
                        username: user.username,
                        email: user.email
                    }
                });
            } catch (loginError) {
                console.error(loginError.message);

                return res.status(500).json({
                    success: false,
                    message: "Login failed."
                });
            }
        }
    );
});

// ==============================
// CREATE MEETING
// ==============================

app.post("/api/meetings", (req, res) => {
    const roomId = "SYNC-" +
        crypto.randomBytes(3).toString("hex").toUpperCase();

    db.run(
        "INSERT INTO meetings (room_id) VALUES (?)",
        [roomId],
        function (err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: "Could not create meeting"
                });
            }

            res.status(201).json({
                success: true,
                message: "Meeting created successfully!",
                roomId: roomId
            });
        }
    );
});

// ==============================
// FILE SHARING
// ==============================

app.post("/api/upload/:roomId", (req, res) => {
    const roomId = req.params.roomId.trim();

    db.get(
        "SELECT room_id FROM meetings WHERE room_id = ?",
        [roomId],
        (err, meeting) => {
            if (err || !meeting) {
                return res.status(404).json({
                    success: false,
                    message: "Meeting room not found"
                });
            }

            upload.single("file")(req, res, (uploadError) => {
                if (uploadError) {
                    return res.status(400).json({
                        success: false,
                        message: uploadError.message
                    });
                }

                if (!req.file) {
                    return res.status(400).json({
                        success: false,
                        message: "Please select a file"
                    });
                }

                res.json({
                    success: true,
                    message: "File uploaded successfully!",
                    file: {
                        name: req.file.originalname,
                        savedName: req.file.filename,
                        size: req.file.size
                    }
                });
            });
        }
    );
});

// ==============================
// CHECK MEETING
// ==============================

app.get("/api/meetings/:roomId", (req, res) => {
    const roomId = req.params.roomId.trim();

    db.get(
        "SELECT room_id, created_at FROM meetings WHERE room_id = ?",
        [roomId],
        (err, meeting) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: "Database error"
                });
            }

            if (!meeting) {
                return res.status(404).json({
                    success: false,
                    error: "Meeting room not found"
                });
            }

            res.json({
                success: true,
                meeting
            });
        }
    );
});

// ==============================
// REAL-TIME COMMUNICATION
// ==============================

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("join-room", (roomId) => {
        if (
            typeof roomId !== "string" ||
            !/^SYNC-[A-F0-9]{6}$/i.test(roomId)
        ) {
            socket.emit("room-error", "Invalid room ID");
            return;
        }

        db.get(
            "SELECT room_id FROM meetings WHERE room_id = ?",
            [roomId],
            (err, meeting) => {
                if (err || !meeting) {
                    socket.emit("room-error", "Meeting room not found");
                    return;
                }

                socket.join(roomId);
                socket.emit("room-joined", roomId);

                socket.to(roomId).emit("user-joined", {
                    message: "A new participant joined!"
                });
            }
        );
    });

    socket.on("chat-message", (data) => {
        if (
            !data ||
            typeof data.roomId !== "string" ||
            typeof data.username !== "string" ||
            typeof data.message !== "string"
        ) {
            return;
        }

        const roomId = data.roomId.trim();
        const username = data.username.trim().slice(0, 30);
        const message = data.message.trim();

        if (
            !socket.rooms.has(roomId) ||
            !username ||
            !message ||
            message.length > 1000
        ) {
            return;
        }

        db.run(
            `INSERT INTO messages (room_id, username, message)
             VALUES (?, ?, ?)`,
            [roomId, username, message],
            function (err) {
                if (err) {
                    console.error("Message save error:", err.message);
                    return;
                }

                io.to(roomId).emit("chat-message", {
                    username,
                    message,
                    id: this.lastID
                });
            }
        );
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

// ==============================
// START SERVER
// ==============================

initDatabase()
    .then(() => {
        server.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("SyncSphere server running!");
            console.log(`http://localhost:${PORT}`);
            console.log("--------------------------------");
        });
    })
    .catch((err) => {
        console.error("Database initialization failed:", err);
        process.exit(1);
    });