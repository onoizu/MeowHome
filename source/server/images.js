// Validate and store uploads in Netlify Blobs. Postgres keeps their paths.
const { randomUUID } = require("node:crypto");
const { fail } = require("./validation");
async function saveImage(value, uploads, allowedPaths = []) {
  if (typeof value !== "string") fail("Please add a photograph.");
  // An edit can reuse only an image already linked to the record.
  if (allowedPaths.includes(value)) return value;
  const match =
    /^data:image\/(jpeg|png|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(value);
  if (!match) fail("Please upload a JPG, PNG or WebP photograph.");
  const data = Buffer.from(match[2], "base64");
  if (!data.length || data.length > 5 * 1024 * 1024)
    fail("Photograph must be smaller than 5 MB.");
  const type = match[1];
  const valid =
    type === "jpeg"
      ? data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
      : type === "png"
        ? data
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : data.subarray(0, 4).toString() === "RIFF" &&
          data.subarray(8, 12).toString() === "WEBP";
  if (!valid) fail("The image contents do not match its file type.");
  const filename = randomUUID() + (type === "jpeg" ? ".jpg" : "." + type);
  await uploads.set(filename, new Blob([data], { type: "image/" + type }));
  return "/uploads/" + filename;
}
async function deleteUnusedImage(db, image, uploads) {
  const match =
    /^\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp))$/i.exec(
      image,
    );
  if (!match) return;
  // This also runs after successful updates. A storage cleanup failure must
  // not report the already committed database write as a failed submission.
  try {
    const referenced = await db
      .prepare(
        "SELECT 1 FROM cats WHERE image=? UNION ALL SELECT 1 FROM diaries WHERE image=? UNION ALL SELECT 1 FROM users WHERE avatar=? LIMIT 1",
      )
      .get(image, image, image);
    if (!referenced) await uploads.delete(match[1]);
  } catch (error) {
    console.error("Could not remove unused uploaded image:", error.code || error.name);
  }
}
// If a write fails, remove the new blob after the database rolls back.
async function writeWithImage(db, uploads, write) {
  let createdImage;
  try {
    return await db.transaction((transaction) =>
      write(transaction, async (value, existing = []) => {
        const image = await saveImage(value, uploads, existing);
        if (!existing.includes(image)) createdImage = image;
        return image;
      }),
    );
  } catch (error) {
    await deleteUnusedImage(db, createdImage, uploads);
    throw error;
  }
}

module.exports = { saveImage, deleteUnusedImage, writeWithImage };
