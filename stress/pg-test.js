'use strict';
// Postgres service test for stress jobs: connect, create, insert, select.
// Usage: node pg-test.js <label> <replica>
const { Client } = require('pg');

async function main() {
  const label = process.argv[2] || 'unknown';
  const replica = process.argv[3] || '0';
  const config = {
    host: process.env.PGHOST || 'postgres',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'stress',
    database: process.env.PGDATABASE || 'stressdb',
  };

  let client;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      client = new Client(config);
      await client.connect();
      break;
    } catch (err) {
      if (client) { try { await client.end(); } catch (_) {} client = undefined; }
      if (attempt === 10) throw err;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  const table = `stress_${process.pid}`;
  await client.query(`CREATE TABLE ${table} (id serial primary key, label text, replica int, ts timestamptz default now())`);
  for (let i = 0; i < 10; i++) {
    await client.query(`INSERT INTO ${table} (label, replica) VALUES ($1, $2)`, [label, Number(replica)]);
  }
  const res = await client.query(`SELECT count(*)::int AS n FROM ${table} WHERE label = $1`, [label]);
  const rows = res.rows[0].n;
  await client.query(`DROP TABLE ${table}`);
  await client.end();
  if (rows !== 10) throw new Error(`expected 10 rows, got ${rows}`);
  console.log(`PG_OK label=${label} replica=${replica} rows=${rows}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
