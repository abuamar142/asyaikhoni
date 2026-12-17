import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'

import { db } from '@/db/client'
import * as authSchema from '@/db/auth-schema'

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:5173'

/**
 * Sign-up publik hanya hidup saat bootstrap akun pertama
 * (`ALLOW_SIGNUP=true bun run db:seed`). Setelah itu akun dibuat dari sesi
 * admin lewat plugin admin.
 */
const allowSignUp = process.env.ALLOW_SIGNUP === 'true'

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: authSchema.user,
      session: authSchema.session,
      account: authSchema.account,
      verification: authSchema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: !allowSignUp,
    minPasswordLength: 10,
  },
  plugins: [admin()],
  trustedOrigins: [
    baseURL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:8094',
    'http://127.0.0.1:8094',
    'https://asyaikhoni.abuamar.online',
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-real-ip'],
    },
  },
})