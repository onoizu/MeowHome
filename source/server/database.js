const { Pool } = require("pg");

// Postgres folds unquoted column names to lowercase. The browser uses camelCase.
const fields = [
  "ownerId", "adopterId", "userId", "catId", "ownerName", "ownerAvatar",
  "catStatus", "rehomerEmail", "passwordHash", "tokenHash", "resetAt", "otherPets",
];
const camelCase = new Map(fields.map((name) => [name.toLowerCase(), name]));
function formatRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [camelCase.get(key) || key, value]),
  );
}

function queries(connection) {
  return {
    prepare(sql) {
      let index = 0;
      const statement = sql.replace(/\?/g, () => "$" + ++index);
      const run = (...values) => connection.query(statement, values);
      return {
        async get(...values) {
          const { rows } = await run(...values);
          return rows[0] && formatRow(rows[0]);
        },
        async all(...values) {
          const { rows } = await run(...values);
          return rows.map(formatRow);
        },
        run,
      };
    },
  };
}

function openDatabase(connectionString) {
  const pool = new Pool({ connectionString, max: 3, connectionTimeoutMillis: 4000 });
  pool.on("error", (error) => console.error("Idle database connection failed:", error.code));
  return {
    ...queries(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const value = await work(queries(client));
        await client.query("COMMIT");
        return value;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

module.exports = { openDatabase };
