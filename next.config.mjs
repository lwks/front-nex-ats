if (process.env.HARNESS_MODE === 'local') {
  if (process.env.NODE_ENV !== 'development' || process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new Error('Local harness cannot be built or served in production/hosted runtimes')
  }
  for (const name of ['NEXT_PUBLIC_API_BASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']) {
    const url = new URL(process.env[name] || '')
    if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error(`Invalid local URL: ${name}`)
  }
}

// Private CV bucket that receives the browser's presigned PUT (lambda-api-next README: CV_S3_BUCKET=cluster, AWS_REGION=us-east-1).
const CV_UPLOAD_ORIGIN = 'https://cluster.s3.us-east-1.amazonaws.com'
const GLOBAL_HEADERS_SOURCE = '/:path((?!api/candidates/(?!me/)[^/]+/cv-download$).*)'

function originOf(value) {
  try { return value ? new URL(value).origin : undefined } catch { return undefined }
}

function reportOnlyContentSecurityPolicy(env = process.env) {
  const connect = ["'self'", originOf(env.NEXT_PUBLIC_SUPABASE_URL), CV_UPLOAD_ORIGIN]
  // The local harness serves the simulated CV upload from the loopback API.
  if (env.HARNESS_MODE === 'local') connect.push(originOf(env.NEXT_PUBLIC_API_BASE_URL))
  const script = ["'self'", "'unsafe-inline'", ...(env.NODE_ENV === 'development' ? ["'unsafe-eval'"] : [])]
  return [
    "default-src 'self'",
    `script-src ${script.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${[...new Set(connect.filter(Boolean))].join(' ')}`,
    "frame-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ')
}

function securityHeaders(env = process.env) {
  return [
    { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), display-capture=()' },
    { key: 'Content-Security-Policy-Report-Only', value: reportOnlyContentSecurityPolicy(env) },
  ]
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  agentRules: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        // Every path except the inline CV PDF, which sets its own headers so the browser viewer can render it.
        source: GLOBAL_HEADERS_SOURCE,
        headers: securityHeaders(),
      },
    ]
  },
}

export default nextConfig
