// Registration, sessions, profile updates and account deletion.
const express = require("express");
const { createHash, randomUUID } = require("node:crypto");
const { saveImage, deleteUnusedImage } = require("../images");
const V = require("../validation");
const A = require("../auth");
function accounts(db, uploads) {
  const router = express.Router();
  router.get("/auth/me", async (req, res) => res.json(req.user || null));
  router.post("/auth/register", async (req, res) => {
    const name = V.text(req.body.name, "Name", 2, 60);
    const email = V.email(req.body.email);
    const password = A.password(req.body.password);
    if (await db.prepare("SELECT id FROM users WHERE email=?").get(email))
      V.fail("This email is already registered.", 409);
    const id = randomUUID();
    await db.prepare(
      "INSERT INTO users(id,name,email,passwordHash) VALUES(?,?,?,?)",
    ).run(id, name, email, A.hashPassword(password));
    await A.createSession(db, req, res, id);
    res.status(201).json({ id, name, email, avatar: null });
  });
  router.post("/auth/login", async (req, res) => {
    const email = V.email(req.body.email);
    const password = A.password(req.body.password);
    const now = Date.now();
    const key = createHash("sha256").update(req.ip).digest("hex");
    await db.prepare("DELETE FROM login_failures WHERE resetAt <= ?").run(now);
    const attempt = await db
      .prepare("SELECT count, resetAt FROM login_failures WHERE key=?")
      .get(key);
    if (attempt && attempt.count >= 20)
      V.fail("Too many sign-in attempts. Please try again later.", 429);
    const user = await db.prepare("SELECT * FROM users WHERE email=?").get(email);
    if (!user || !A.checkPassword(password, user.passwordHash)) {
      await db.prepare(
        "INSERT INTO login_failures(key,count,resetAt) VALUES(?,?,?) ON CONFLICT (key) DO UPDATE SET count=login_failures.count+1",
      ).run(key, 1, now + 15 * 60 * 1000);
      V.fail("Email or password is incorrect.", 401);
    }
    await db.prepare("DELETE FROM login_failures WHERE key=?").run(key);
    await A.createSession(db, req, res, user.id);
    res.json({ id: user.id, name: user.name, email: user.email, avatar: user.avatar });
  });
  router.post("/auth/logout", async (req, res) => {
    await db.prepare("DELETE FROM sessions WHERE tokenHash=?").run(
      A.sessionHash(A.readToken(req)),
    );
    res.clearCookie(A.cookieName, { path: "/" });
    res.json({ ok: true });
  });
  router.patch("/profile", A.requireUser, async (req, res) => {
    const name = V.text(req.body.name, "Name", 2, 60);
    const email = V.email(req.body.email);
    const { id } = req.user;
    const requestedAvatar = req.body.avatar;
    let oldAvatar, avatar, uploadedAvatar;
    try {
      await db.transaction(async (db) => {
        const other = await db
          .prepare("SELECT id FROM users WHERE email=? AND id<>?")
          .get(email, id);
        if (other) V.fail("This email is already registered.", 409);
        const user = await db.prepare("SELECT avatar FROM users WHERE id=? FOR UPDATE").get(id);
        if (!user) V.fail("Please sign in first.", 401);
        oldAvatar = user.avatar;
        avatar = oldAvatar;
        if (requestedAvatar === null) avatar = null;
        else if (requestedAvatar !== undefined) {
          uploadedAvatar = await saveImage(requestedAvatar, uploads);
          avatar = uploadedAvatar;
        }
        await db.prepare("UPDATE users SET name=?,email=?,avatar=? WHERE id=?")
          .run(name, email, avatar, id);
      });
    } catch (error) {
      if (uploadedAvatar) await deleteUnusedImage(db, uploadedAvatar, uploads);
      throw error;
    }
    if (oldAvatar !== avatar) await deleteUnusedImage(db, oldAvatar, uploads);
    res.json({ id, name, email, avatar });
  });
  router.patch("/profile/password", A.requireUser, async (req, res) => {
    const currentPassword = A.password(req.body.currentPassword);
    const newPassword = A.password(req.body.newPassword);
    if (currentPassword === newPassword)
      V.fail("New password must be different from the current password.");
    const user = await db
      .prepare("SELECT passwordHash FROM users WHERE id=?")
      .get(req.user.id);
    if (!user || !A.checkPassword(currentPassword, user.passwordHash))
      V.fail("Current password is incorrect.", 403);
    await db.prepare("UPDATE users SET passwordHash=? WHERE id=?").run(
      A.hashPassword(newPassword),
      req.user.id,
    );
    res.json({ ok: true });
  });
  router.delete("/profile", A.requireUser, async (req, res) => {
    const user = await db.prepare("SELECT * FROM users WHERE id=?").get(req.user.id);
    if (!user || !A.checkPassword(A.password(req.body.password), user.passwordHash))
      V.fail("Password is incorrect.", 403);
    const { total } = await db
      .prepare(
        `SELECT
      (SELECT count(*) FROM cats WHERE ownerId=? OR adopterId=?) +
      (SELECT count(*) FROM applications WHERE userId=?) +
      (SELECT count(*) FROM diaries WHERE userId=?) AS total`,
      )
      .get(user.id, user.id, user.id, user.id);
    if (Number(total))
      V.fail(
        "Remove your listings, applications and diaries before deleting this account. Completed adoption records must be kept.",
        409,
      );
    await db.prepare("DELETE FROM users WHERE id=?").run(user.id);
    await deleteUnusedImage(db, user.avatar, uploads);
    res.clearCookie(A.cookieName, { path: "/" });
    res.json({ ok: true });
  });
  return router;
}
module.exports = accounts;
