// Check adoption status changes inside a transaction.
const express = require("express");
const { randomUUID } = require("node:crypto");
const { requireUser } = require("../auth");
const { transaction } = require("../database");
const V = require("../validation");
const editableStatuses = ["pending", "contacting"];
const activeStatuses = [...editableStatuses, "accepted"];

function canReviewApplication(application, nextStatus) {
  const catIsAvailable = application.catStatus === "available";

  switch (nextStatus) {
    case "contacting":
      return application.status === "pending" && catIsAvailable;
    case "accepted":
      return editableStatuses.includes(application.status) && catIsAvailable;
    case "rejected":
      return activeStatuses.includes(application.status);
    case "completed":
      return application.status === "accepted" && application.catStatus === "reserved";
    default:
      return false;
  }
}

function applications(db) {
  const router = express.Router();
  router.use(requireUser);
  function findVisibleApplication(req) {
    const row = db
      .prepare(
        "SELECT a.*,c.ownerId,c.status AS catStatus FROM applications a JOIN cats c ON a.catId=c.id WHERE a.id=?",
      )
      .get(req.params.id);
    if (!row) V.fail("Application not found.", 404);
    if (row.userId !== req.user.id && row.ownerId !== req.user.id)
      V.fail("This application is private.", 403);
    return row;
  }
  router.get("/", (req, res) => {
    const rows = db
      .prepare(
        `SELECT a.*,CASE WHEN a.status IN ('contacting','accepted','completed') THEN u.email ELSE NULL END AS rehomerEmail
      FROM applications a JOIN cats c ON a.catId=c.id JOIN users u ON c.ownerId=u.id
      WHERE a.userId=? OR c.ownerId=? ORDER BY a.created DESC,a.id`,
      )
      .all(req.user.id, req.user.id);
    res.json(rows);
  });
  router.post("/", (req, res) => {
    if (req.body.consent !== true) V.fail("Please agree to share your application with the rehomer.");
    const { name, email, experience, home, reason } = V.applicationInput(req.body);
    const catId = V.text(req.body.catId, "Cat ID", 1, 80);
    const id = randomUUID();
    transaction(db, () => {
      const cat = db.prepare("SELECT * FROM cats WHERE id=?").get(catId);
      if (!cat) V.fail("Cat listing not found.", 404);
      if (cat.ownerId === req.user.id)
        V.fail("You cannot apply for your own cat.", 403);
      if (cat.status !== "available")
        V.fail("This cat is not currently accepting applications.", 409);
      const duplicate = db
        .prepare(
          "SELECT id FROM applications WHERE catId=? AND userId=? AND status IN ('pending','contacting','accepted','completed')",
        )
        .get(cat.id, req.user.id);
      if (duplicate)
        V.fail("You already have an active application for this cat.", 409);
      db.prepare(
        "INSERT INTO applications(id,catId,userId,name,email,experience,home,reason) VALUES(?,?,?,?,?,?,?,?)",
      ).run(id, cat.id, req.user.id, name, email, experience, home, reason);
    });
    res.status(201).json({ id });
  });
  router.put("/:id", (req, res) => {
    const application = findVisibleApplication(req);
    if (application.userId !== req.user.id)
      V.fail("Only the applicant can edit these details.", 403);
    if (
      !editableStatuses.includes(application.status) ||
      application.catStatus !== "available"
    )
      V.fail("This application can no longer be edited.", 409);

    const { name, email, experience, home, reason } = V.applicationInput(req.body);
    db.prepare(
      "UPDATE applications SET name=?,email=?,experience=?,home=?,reason=? WHERE id=?",
    ).run(name, email, experience, home, reason, application.id);
    res.json({ ok: true });
  });
  router.patch("/:id/status", (req, res) => {
    const nextStatus = V.choice(
      req.body.status,
      ["contacting", "accepted", "rejected", "withdrawn", "completed"],
      "application status",
    );
    transaction(db, () => {
      const application = findVisibleApplication(req);
      if (nextStatus === "withdrawn") {
        if (application.userId !== req.user.id)
          V.fail("Only the applicant can withdraw.", 403);
        if (!activeStatuses.includes(application.status))
          V.fail("This application can no longer be withdrawn.", 409);
      } else {
        if (application.ownerId !== req.user.id)
          V.fail("Only the rehomer can review applications.", 403);
        if (!canReviewApplication(application, nextStatus))
          V.fail("This action is not available for the current status.", 409);
      }

      db.prepare("UPDATE applications SET status=? WHERE id=?").run(
        nextStatus,
        application.id,
      );

      const { catId, userId: applicantId } = application;
      if (nextStatus === "accepted") {
        db.prepare("UPDATE cats SET status='reserved' WHERE id=?").run(catId);
      }

      // Cancelling acceptance reopens the listing and preserves other applications.
      const cancelledAcceptance =
        application.status === "accepted" &&
        (nextStatus === "withdrawn" || nextStatus === "rejected");
      if (cancelledAcceptance) {
        db.prepare("UPDATE cats SET status='available' WHERE id=?").run(catId);
      }

      if (nextStatus === "completed") {
        db.prepare(
          "UPDATE cats SET status='adopted',adopterId=? WHERE id=?",
        ).run(applicantId, catId);
        db.prepare(
          "UPDATE applications SET status='closed' WHERE catId=? AND id<>? AND status IN ('pending','contacting')",
        ).run(catId, application.id);
      }
    });
    res.json({ ok: true });
  });
  router.delete("/:id", (req, res) => {
    const application = findVisibleApplication(req);
    if (application.userId !== req.user.id)
      V.fail("Only the applicant can delete this record.", 403);
    if (!["withdrawn", "rejected", "closed"].includes(application.status))
      V.fail("Only inactive applications can be deleted.", 409);
    db.prepare("DELETE FROM applications WHERE id=?").run(application.id);
    res.json({ ok: true });
  });
  return router;
}
module.exports = applications;
