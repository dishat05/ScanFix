// Vercel serverless entry point.
// Re-exports the Express app so Vercel can invoke it as a function.
// The app itself skips `app.listen` when process.env.VERCEL is set.
import app from '../server/index.js';

export default app;
