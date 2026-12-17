// src/db/client.ts membaca DATABASE_URL saat import, jadi set sebelum modul tes dimuat.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
