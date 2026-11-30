// Save favourites and preparation checklist items for the signed-in user.
const express = require("express");
const { requireUser } = require("../auth");
const { fail } = require("../validation");
function preferences(db) {
  const router = express.Router();
  router.use(requireUser);
  router.get("/favourites", async (req, res) =>
    res.json(
      (await db
        .prepare("SELECT catId FROM favourites WHERE userId=?")
        .all(req.user.id))
        .map((r) => r.catId),
    ),
  );
  router.put("/favourites/:id", async (req, res) => {
    if (!(await db.prepare("SELECT id FROM cats WHERE id=?").get(req.params.id)))
      fail("Cat listing not found.", 404);
    await db.prepare(
      "INSERT INTO favourites(userId,catId) VALUES(?,?) ON CONFLICT DO NOTHING",
    ).run(req.user.id, req.params.id);
    res.json({ ok: true });
  });
  router.delete("/favourites/:id", async (req, res) => {
    await db.prepare("DELETE FROM favourites WHERE userId=? AND catId=?").run(
      req.user.id,
      req.params.id,
    );
    res.json({ ok: true });
  });
  router.get("/checklist", async (req, res) =>
    res.json(
      (await db
        .prepare("SELECT item FROM checklist WHERE userId=? ORDER BY item")
        .all(req.user.id))
        .map((r) => r.item),
    ),
  );
  router.put("/checklist/:item", async (req, res) => {
    const item = Number(req.params.item);
    if (!Number.isInteger(item) || item < 0 || item > 6)
      fail("Invalid checklist item.");
    if (typeof req.body.checked !== "boolean")
      fail("Checked must be true or false.");
    if (req.body.checked)
      await db.prepare(
        "INSERT INTO checklist(userId,item) VALUES(?,?) ON CONFLICT DO NOTHING",
      ).run(req.user.id, item);
    else
      await db.prepare("DELETE FROM checklist WHERE userId=? AND item=?").run(
        req.user.id,
        item,
      );
    res.json({ ok: true });
  });
  return router;
}
module.exports = preferences;
