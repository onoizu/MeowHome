import "express";
import { getConnectionString } from "@netlify/database";
import { getStore } from "@netlify/blobs";
import { getContext, onShutdown } from "@netlify/server";
import database from "../../server/database.js";
import server from "../../server/app.js";

const db = database.openDatabase(getConnectionString());
onShutdown(() => db.close());

const getUploads = () => getStore({ name: "meowhome-uploads", consistency: "strong" });
const uploads = {
  get: (key, options) => getUploads().get(key, options),
  set: (key, image) => getUploads().set(key, image),
  delete: (key) => getUploads().delete(key),
};
export default server.createApp({
  db,
  uploads,
  secure: true,
  requestOrigin: () => getContext().url.origin,
});
