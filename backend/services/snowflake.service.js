import { connection } from "../config/snowflake.js";

let isConnected = false;

/* Ensure connection ONCE */
function ensureConnection() {
  return new Promise((resolve, reject) => {
    if (isConnected) return resolve();

    connection.connect((err) => {
      if (err) reject(err);
      else {
        isConnected = true;
        console.log("Snowflake connected (service)");
        resolve();
      }
    });
  });
}

/* Core executor */
async function runQuery(sql) {
  await ensureConnection();

  return new Promise((resolve, reject) => {
    connection.execute({
      sqlText: sql,
      complete: (err, stmt, rows) => {
        if (err) reject(err);
        else resolve(rows);
      },
    });
  });
}

/* Public executor */
export async function executeQuery(sql) {
  if (!sql || typeof sql !== "string") {
    throw new Error("Invalid SQL");
  }
  return runQuery(sql);
}

/* Test route helper */
export async function getOrdersSample() {
  return runQuery("SELECT * FROM ORDERS LIMIT 5;");
}
