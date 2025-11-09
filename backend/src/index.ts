import { createServer } from './adapters/inbound/http/server';

const PORT = process.env.PORT || 3001;

const app = createServer();

app.listen(PORT, () => {
  console.log(`🚀 Fuel EU Maritime Backend Server running on port ${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}`);
  console.log(`❤️  Health check at http://localhost:${PORT}/health`);
});