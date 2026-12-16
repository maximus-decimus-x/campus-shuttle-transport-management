
import { pool, query, DB_SCHEMA_SQL } from "../../config/db";
import { ResourceConfig } from "./resource.config";

const schema = DB_SCHEMA_SQL;

export const resourceRepository = {
  async list(config: ResourceConfig, options: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
    routeid?: number;
    tripsid?: number;
    vehicleid?: number;
    userId?: number;
    isManager: boolean;
    sort?: string;
    order: string;
  }) {
    const values: unknown[] = [];
    const where: string[] = [];

    const add = (sql: string, value: unknown) => {
      values.push(value);
      where.push(sql.replace("?", `$${values.length}`));
    };

    if (config.owner && !options.isManager) {
      add(`${config.owner} = ?`, options.userId);
    }

    if (options.status && config.fields.status) {
      add(`status = ?`, options.status);
    }

    for (const field of ["routeid", "tripsid", "vehicleid"] as const) {
      const value = options[field];

      if (value !== undefined && (config.fields as any)[field]) {
        add(`${field} = ?`, value);
      }
    }

    if (options.search && config.search.length) {
      const clauses = config.search.map(
        col => `${col}::text ILIKE $${values.length + 1}`
      );

      values.push(`%${options.search}%`);
      where.push(`(${clauses.join(" OR ")})`);
    }

    const whereSql = where.length
      ? `WHERE ${where.join(" AND ")}`
      : "";

    const sort =
      options.sort &&
      [config.id, ...config.search, ...Object.keys(config.fields)].includes(options.sort)
        ? options.sort
        : config.id;

    const order =
      options.order.toLowerCase() === "desc" ? "DESC" : "ASC";

    const offset = (options.page - 1) * options.limit;

    const count = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM ${schema}.${config.table}
       ${whereSql}`,
      values
    );

    const rows = await query(
      `SELECT *
       FROM ${schema}.${config.table}
       ${whereSql}
       ORDER BY ${sort} ${order}
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, options.limit, offset]
    );

    const total = Number(count.rows[0]?.count ?? 0);

    return {
      items: rows.rows,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        pages: Math.ceil(total / options.limit)
      }
    };
  },

  async find(
    config: ResourceConfig,
    id: number,
    userId: number,
    isManager: boolean
  ) {
    const ownerClause =
      config.owner && !isManager
        ? ` AND ${config.owner} = $2`
        : "";

    const values = ownerClause
      ? [id, userId]
      : [id];

    const result = await query(
      `SELECT *
       FROM ${schema}.${config.table}
       WHERE ${config.id} = $1${ownerClause}`,
      values
    );

    return result.rows[0] ?? null;
  },

  async create(
    config: ResourceConfig,
    input: Record<string, unknown>,
    userId: number
  ) {
    const data = { ...input };

    if (config.owner) {
      data[config.owner] = userId;
    }

    const columns = Object.keys(data);
    const values = columns.map(k => data[k]);
    const placeholders = columns.map((_, i) => `$${i + 1}`);

    const result = await query(
      `INSERT INTO ${schema}.${config.table}
       (${columns.join(",")})
       VALUES (${placeholders.join(",")})
       RETURNING *`,
      values
    );

    return result.rows[0];
  },

  // Special transaction for creating a booking
  // and its corresponding trip_passenger record.
  async createBooking(
    input: {
      seatsbooked: number;
      tripsid: number;
      passengerid: number;
      status: string;
      traveldate?: string;
    },
    userId: number
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Reserve the next trip_passenger identity value.
      const idResult = await client.query(
        `SELECT nextval(
          '"CAMPUS_SHUTTLE_MANAGEMENT".trip_passenger_tripid_seq'::regclass
        ) AS trip_passid`
      );

      const tripPassId = Number(idResult.rows[0].trip_passid);

      let bookingDate: string | null = null;
      if (input.traveldate && /^\d{4}-\d{2}-\d{2}$/.test(input.traveldate)) {
        const tripResult = await client.query(
          `SELECT t.departuretime, s.departuretime AS schedule_time
           FROM ${schema}.trips t
           LEFT JOIN ${schema}.schedules s ON s.tripsid = t.tripsid
           WHERE t.tripsid = $1
           LIMIT 1`,
          [input.tripsid]
        );
        const tripRow = tripResult.rows[0];
        let timePart = "00:00:00";
        if (tripRow?.schedule_time) {
          const raw = String(tripRow.schedule_time);
          timePart = raw.length === 5 ? `${raw}:00` : raw.slice(0, 8);
        } else if (tripRow?.departuretime) {
          const stamp = String(tripRow.departuretime);
          const match = stamp.match(/T(\d{2}:\d{2}:\d{2})/) || stamp.match(/\s(\d{2}:\d{2}:\d{2})/);
          if (match && match[1]) timePart = match[1];
        }
        bookingDate = `${input.traveldate} ${timePart}`;
      }

      const bookingResult = bookingDate
        ? await client.query(
            `INSERT INTO ${schema}.bookings
             (trip_passid, userid, seatsbooked, tripsid, bookingdate)
             VALUES ($1, $2, $3, $4, $5::timestamp)
             RETURNING *`,
            [tripPassId, userId, input.seatsbooked, input.tripsid, bookingDate]
          )
        : await client.query(
            `INSERT INTO ${schema}.bookings
             (trip_passid, userid, seatsbooked, tripsid)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [tripPassId, userId, input.seatsbooked, input.tripsid]
          );

      const booking = bookingResult.rows[0];

      // Insert the linked trip_passenger record.
      // OVERRIDING SYSTEM VALUE allows the reserved identity ID.
      const passengerResult = await client.query(
        `INSERT INTO ${schema}.trip_passenger
         (trip_passid, bookingid, passengerid, status)
         OVERRIDING SYSTEM VALUE
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          tripPassId,
          booking.bookingid,
          input.passengerid,
          input.status
        ]
      );

      await client.query("COMMIT");

      return {
        ...booking,
        passenger: passengerResult.rows[0]
      };

    } catch (error) {
      await client.query("ROLLBACK");
      throw error;

    } finally {
      client.release();
    }
  },

  async update(
    config: ResourceConfig,
    id: number,
    input: Record<string, unknown>,
    userId: number,
    isManager: boolean
  ) {
    const columns = Object.keys(input);

    if (!columns.length) {
      return this.find(config, id, userId, isManager);
    }

    const values = columns.map(k => input[k]);

    const assignments = columns.map(
      (k, i) => `${k} = $${i + 1}`
    );

    values.push(id);

    let where = `${config.id} = $${values.length}`;

    if (config.owner && !isManager) {
      values.push(userId);
      where += ` AND ${config.owner} = $${values.length}`;
    }

    const result = await query(
      `UPDATE ${schema}.${config.table}
       SET ${assignments.join(", ")}
       WHERE ${where}
       RETURNING *`,
      values
    );

    return result.rows[0] ?? null;
  },

  async remove(
    config: ResourceConfig,
    id: number,
    userId: number,
    isManager: boolean
  ) {
    const values: unknown[] = [id];

    let where = `${config.id} = $1`;

    if (config.owner && !isManager) {
      values.push(userId);
      where += ` AND ${config.owner} = $2`;
    }

    const result = await query(
      `DELETE FROM ${schema}.${config.table}
       WHERE ${where}
       RETURNING ${config.id}`,
      values
    );

    return result.rowCount === 1;
  }
};
