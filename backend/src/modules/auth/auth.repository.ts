
import { pool, query, DB_SCHEMA_SQL } from "../../config/db";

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
