const express = require("express");
const path = require("path");
const { promises: fs } = require("fs");
const crypto = require("crypto");

const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");

async function ensureDataFile() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(USERS_FILE).catch(async () => {
      await fs.writeFile(USERS_FILE, JSON.stringify([]));
    });
    await fs.access(SESSIONS_FILE).catch(async () => {
      await fs.writeFile(SESSIONS_FILE, JSON.stringify({}));
    });
  } catch {}
}

async function readUsers() {
  await ensureDataFile();
  const raw = await fs.readFile(USERS_FILE, "utf8");
  return JSON.parse(raw || "[]");
}

async function writeUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

async function readSessions() {
  await ensureDataFile();
  const raw = await fs.readFile(SESSIONS_FILE, "utf8");
  return JSON.parse(raw || "{}");
}

async function writeSessions(sessions) {
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString("hex");
  const h = crypto.createHmac("sha256", s).update(password).digest("hex");
  return { hash: `${s}:${h}`, salt: s };
}

function verifyPassword(password, stored) {
  const [salt, h] = (stored || "").split(":");
  if (!salt || !h) return false;
  const { hash } = hashPassword(password, salt);
  return hash === stored;
}

router.post("/register", async (req, res) => {
  try {
    const { email, password, username, role } = req.body || {};
    if (!email || !password || !role) return res.status(400).send({ message: "email, password, role required" });
    const users = await readUsers();
    if (users.find((u) => u.email === email)) return res.status(409).send({ message: "email already exists" });
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const { hash } = hashPassword(password);
    const user = { _id: id, email, username: username || "", role, passwordHash: hash, createdAt: new Date().toISOString() };
    users.push(user);
    await writeUsers(users);
    const { passwordHash, ...safe } = user;
    const sessions = await readSessions();
    const token = crypto.randomBytes(24).toString("hex");
    sessions[token] = { userId: user._id, createdAt: Date.now() };
    await writeSessions(sessions);
    return res.status(201).send({ user: safe, token });
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).send({ message: "email, password required" });
    const users = await readUsers();
    const user = users.find((u) => u.email === email);
    if (!user) return res.status(401).send({ message: "invalid credentials" });
    if (!verifyPassword(password, user.passwordHash)) return res.status(401).send({ message: "invalid credentials" });
    const { passwordHash, ...safe } = user;
    const sessions = await readSessions();
    const token = crypto.randomBytes(24).toString("hex");
    sessions[token] = { userId: user._id, createdAt: Date.now() };
    await writeSessions(sessions);
    return res.status(200).send({ user: safe, token });
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

router.get("/me", async (req, res) => {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).send({ message: "no token" });
    const sessions = await readSessions();
    const session = sessions[token];
    if (!session) return res.status(401).send({ message: "invalid token" });
    const users = await readUsers();
    const user = users.find(u => u._id === session.userId);
    if (!user) return res.status(401).send({ message: "invalid token" });
    const { passwordHash, ...safe } = user;
    return res.status(200).send({ user: safe });
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(200).send({ ok: true });
    const sessions = await readSessions();
    if (sessions[token]) {
      delete sessions[token];
      await writeSessions(sessions);
    }
    return res.status(200).send({ ok: true });
  } catch (e) {
    return res.status(500).send({ message: "internal error" });
  }
});

module.exports = router;
