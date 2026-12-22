const allowedOrigins = Array.from(
  new Set(
    [
      "https://onde-ta-passando.vercel.app",
      "https://onde-ta-passando.netlify.app",
      process.env.FRONTEND_URL,
    ].filter(Boolean)
  )
);

const corsConfig = {
  origin:
    process.env.NODE_ENV === "production"
      ? allowedOrigins
      : ["http://localhost:3000"],

  credentials: true,

  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],

  maxAge: 86400,

  optionsSuccessStatus: 200,
};

module.exports = corsConfig;
