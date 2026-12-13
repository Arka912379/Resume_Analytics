import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const publicSettings = [
  'VITE_FIREBASE_API_KEY',
  'VITE_AUTHDOMAIN',
  'VITE_PROJECTID',
  'VITE_STORAGEBUCKET',
  'VITE_MESSAGEINGSENDERID',
  'VITE_APPID',
  'VITE_MEASUREMENTID',
  'VITE_BACKEND_URL',
]

export default defineConfig(({ mode }) => {
  const clientDir = fileURLToPath(new URL('.', import.meta.url))
  const env = loadEnv(mode, clientDir, publicSettings)
  if (!env.VITE_FIREBASE_API_KEY?.trim()) {
    throw new Error('Set VITE_FIREBASE_API_KEY to the public web API key from your Firebase app configuration.')
  }

  return {
    envPrefix: [],
    define: Object.fromEntries(publicSettings
      .filter(name => env[name] !== undefined)
      .map(name => [`import.meta.env.${name}`, JSON.stringify(env[name])])),
    plugins: [tailwindcss(), react()],
  }
})
