
import { PoolClient } from "pg";
import { pool, query, DB_SCHEMA_SQL } from "../../config/db";

async function ensureStudentAndPassenger(
  client: PoolClient,
  user: { firstname: string; lastname: string; phone: string; email: string },
  extras?: { department?: string; batch?: string }
) {
  const name = `${user.firstname} ${user.lastname}`.trim();
  const department = (extras?.department || "General").slice(0, 50);
  const batch = (extras?.batch || "N/A").slice(0, 20);
  const email = user.email ? user.email.slice(0, 100) : null;

  const existingStudent = await client.query(
    `SELECT studentid
     FROM ${DB_SCHEMA_SQL}.students
     WHERE phone = $1
     LIMIT 1`,
    [user.phone]
  );

  let studentId = existingStudent.rows[0]?.studentid as number | undefined;

  if (!studentId) {
    const created = await client.query(
      `INSERT INTO ${DB_SCHEMA_SQL}.students
       (name, department, batch, phone)
       VALUES ($1, $2, $3, $4)
       RETURNING studentid`,
      [name, department, batch, user.phone]
    );
    studentId = created.rows[0].studentid;
  }

  const existingPassenger = await client.query(
    `SELECT passengerid
     FROM ${DB_SCHEMA_SQL}.passengers
     WHERE studentid = $1
        OR contact = $2
        OR (email IS NOT NULL AND lower(email) = lower($3))
     LIMIT 1`,
    [studentId, user.phone, user.email]
  );

  if (!existingPassenger.rows[0]) {
    await client.query(
      `INSERT INTO ${DB_SCHEMA_SQL}.passengers
       (studentid, name, contact, email)
       VALUES ($1, $2, $3, $4)`,
      [studentId, name, user.phone, email]
    );
  }
}

export type UserRow = {
  userid: number;
  firstname: string;
  lastname: string;
  phone: string;
  email: string;
  role: string;
  password_hash: string | null;
};

export const authRepository = {

  async findByEmail(email: string) {
    const result = await query<UserRow>(
      `SELECT
          u.userid,
          u.firstname,
          u.lastname,
          u.phone,
          u.email,
          u.role,
          c.password_hash
       FROM ${DB_SCHEMA_SQL}.users u
       LEFT JOIN ${DB_SCHEMA_SQL}.user_credentials c
       ON u.userid = c.userid
       WHERE lower(u.email) = lower($1)`,
      [email]
    );

    return result.rows[0] ?? null;
  },

  async create(input: {
    firstname: string;
    lastname: string;
    phone: string;
    email: string;
    passwordHash: string;
    department?: string;
    batch?: string;
  }) {

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `INSERT INTO ${DB_SCHEMA_SQL}.users
         (firstname, lastname, phone, email, role)
         VALUES ($1, $2, $3, $4, 'student')
         RETURNING userid, firstname, lastname, phone, email, role`,
        [
          input.firstname,
          input.lastname,
          input.phone,
          input.email
        ]
      );

      const user = result.rows[0];

      await client.query(
        `INSERT INTO ${DB_SCHEMA_SQL}.user_credentials
         (userid, password_hash)
         VALUES ($1, $2)`,
        [user.userid, input.passwordHash]
      );

      await ensureStudentAndPassenger(client, user, {
        department: input.department,
        batch: input.batch
      });

      await client.query("COMMIT");

      return {
        ...user,
        password_hash: input.passwordHash
      };

    } catch (error) {
      await client.query("ROLLBACK");
      throw error;

    } finally {
      client.release();
    }
  },

  async ensureStudentProfile(
    user: { firstname: string; lastname: string; phone: string; email: string; role: string },
    extras?: { department?: string; batch?: string }
  ) {
    if (String(user.role || "").toLowerCase() !== "student") {
      return;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await ensureStudentAndPassenger(client, user, extras);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async storeRefresh(
    userId: number,
    hash: string,
    expiresAt: Date
  ) {
    await query(
      `INSERT INTO ${DB_SCHEMA_SQL}.refresh_tokens
       (userid, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, hash, expiresAt]
    );
  },

  async consumeRefresh(hash: string) {
    const clientResult = await query(
      `UPDATE ${DB_SCHEMA_SQL}.refresh_tokens
       SET revoked_at = CURRENT_TIMESTAMP
       WHERE token_hash = $1
       AND revoked_at IS NULL
       AND expires_at > CURRENT_TIMESTAMP
       RETURNING userid`,
      [hash]
    );

    return clientResult.rows[0] as
      { userid: number } | undefined;
  },

  async findPublicById(id: number) {
    const result = await query(
      `SELECT userid, firstname, lastname, phone, email, role
       FROM ${DB_SCHEMA_SQL}.users
       WHERE userid = $1`,
      [id]
    );

    return result.rows[0] ?? null;
  }
};
