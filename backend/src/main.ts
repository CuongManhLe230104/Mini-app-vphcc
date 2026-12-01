import { NestFactory } from '@nestjs/core';
import { createValidationPipe } from './common/validation.pipe';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Validation pipe toàn cục
  app.useGlobalPipes(createValidationPipe());

  // Tắt ETag để tránh lỗi 304 Not Modified làm rỗng dữ liệu hoặc lỗi cache CORS trên WebView điện thoại
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('etag', false);

  // Chỉ tin tưởng header X-Forwarded-For từ reverse proxy khi TRUST_PROXY được cấu hình tường minh trên VPS
  const trustProxy = config.get<string>('TRUST_PROXY', '').trim();
  if (trustProxy) {
    if (trustProxy === 'true' || trustProxy === '1') {
      expressApp.set('trust proxy', 1);
    } else if (/^\d+$/.test(trustProxy)) {
      expressApp.set('trust proxy', Number(trustProxy));
    } else {
      expressApp.set(
        'trust proxy',
        trustProxy.split(',').map(s => s.trim()).filter(Boolean),
      );
    }
  }

  expressApp.use((req: any, res: any, next: () => void) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.on('finish', () => {
      // Không ghi query string hay request body của các luồng nhạy cảm vào log truy cập
      const safePath = String(req.originalUrl || req.url || '').split('?')[0];
      console.log(
        `[API] ${req.method} ${safePath} -> ${res.statusCode} (Origin: ${req.headers.origin || 'none'})`,
      );
    });
    next();
  });

  // Kiểm soát CORS: cho phép các origin khai báo trong CORS_ORIGIN, domain Zalo Mini App WebView và domain *.ttpvhcc.pro.vn
  const isProd = config.get<string>('NODE_ENV', 'development') === 'production';
  const configuredOrigins = new Set(
    config
      .get<string>('CORS_ORIGIN', '')
      .split(',')
      .map(s => s.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );

  const isAllowedOrigin = (origin?: string): boolean => {
    if (!origin || origin === 'null') return true;
    const normalized = origin.replace(/\/$/, '');
    if (configuredOrigins.has(normalized)) return true;
    if (/^https:\/\/([a-z0-9-]+\.)?(zdn\.vn|zadn\.vn|zalo\.me|zaloplatforms\.com|ttpvhcc\.pro\.vn)$/i.test(normalized)) {
      return true;
    }
    if (!isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
      return true;
    }
    return false;
  };

  app.enableCors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'ngrok-skip-browser-warning', 'Idempotency-Key'],
  });

  // Prefix API
  app.setGlobalPrefix('api/v1');

  app.enableShutdownHooks();
  const port = Number(config.get<string>('PORT', '3001'));
  await app.listen(port);
  console.log(`🚀 Backend đang chạy tại http://localhost:${port}/api/v1`);
}

bootstrap();

