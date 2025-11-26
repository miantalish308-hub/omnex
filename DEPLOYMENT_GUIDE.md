# 🚀 OMNEX APPAREL ERP - DEPLOYMENT GUIDE

Production deployment guide for the Omnex Apparel ERP system.

## 📋 Pre-Deployment Checklist

### Security
- [ ] Changed all default passwords
- [ ] Generated strong JWT secret (32+ characters)
- [ ] Configured HTTPS/SSL certificates
- [ ] Updated CORS settings for production domain
- [ ] Enabled database SSL connections
- [ ] Set up firewall rules
- [ ] Configured rate limiting
- [ ] Set up security headers

### Configuration
- [ ] Environment variables configured for production
- [ ] Database backup strategy in place
- [ ] Logging and monitoring set up
- [ ] Error tracking configured (e.g., Sentry)
- [ ] Email service configured (if applicable)
- [ ] CDN configured for static assets (if applicable)

### Testing
- [ ] All modules tested thoroughly
- [ ] Load testing completed
- [ ] Security audit performed
- [ ] Database migrations tested
- [ ] Backup/restore tested

## 🌐 Deployment Options

### Option 1: Traditional VPS/Cloud Server

#### 1.1 Server Requirements

**Minimum Specifications:**
- CPU: 2 cores
- RAM: 4 GB
- Storage: 50 GB SSD
- OS: Ubuntu 22.04 LTS (recommended) or Windows Server 2019+

**Recommended for Production:**
- CPU: 4+ cores
- RAM: 8+ GB
- Storage: 100+ GB SSD

#### 1.2 Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL 15
sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -
sudo apt update
sudo apt install -y postgresql-15

# Install Redis
sudo apt install -y redis-server

# Install Nginx
sudo apt install -y nginx

# Install PM2 (Process Manager)
sudo npm install -g pm2
```

#### 1.3 Application Deployment

```bash
# Create application directory
sudo mkdir -p /var/www/omnex-erp
sudo chown $USER:$USER /var/www/omnex-erp

# Clone/upload your application
cd /var/www/omnex-erp
# Upload via Git, FTP, or SCP

# Install dependencies
npm install --production

# Setup environment variables
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
# Edit .env files with production values

# Build applications
npm run build

# Setup database
cd apps/backend
npm run db:migrate:deploy

# Start applications with PM2
cd /var/www/omnex-erp

# Backend
pm2 start apps/backend/dist/server.js --name omnex-backend

# Frontend
cd apps/frontend
pm2 start npm --name omnex-frontend -- start

# Save PM2 configuration
pm2 save
pm2 startup
```

#### 1.4 Nginx Configuration

```nginx
# /etc/nginx/sites-available/omnex-erp

# Backend API
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Frontend Application
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/omnex-erp /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

#### 1.5 SSL/HTTPS Setup (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain SSL certificates
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com

# Auto-renewal test
sudo certbot renew --dry-run
```

### Option 2: Docker Deployment

#### 2.1 Create Dockerfile for Backend

```dockerfile
# apps/backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run db:generate
RUN npm run build

EXPOSE 5000

CMD ["npm", "start"]
```

#### 2.2 Create Dockerfile for Frontend

```dockerfile
# apps/frontend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

#### 2.3 Docker Compose Configuration

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: omnex_erp
      POSTGRES_USER: omnex_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    restart: unless-stopped

  backend:
    build:
      context: ./apps/backend
      dockerfile: Dockerfile
    environment:
      DATABASE_URL: postgresql://omnex_user:${DB_PASSWORD}@postgres:5432/omnex_erp
      REDIS_URL: redis://redis:6379
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
    ports:
      - "5000:5000"
    depends_on:
      - postgres
      - redis
    restart: unless-stopped

  frontend:
    build:
      context: ./apps/frontend
      dockerfile: Dockerfile
    environment:
      NEXT_PUBLIC_API_URL: https://api.yourdomain.com/api/v1
    ports:
      - "3000:3000"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
```

```bash
# Deploy with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Option 3: Cloud Platform Deployment

#### 3.1 AWS Deployment

**Services:**
- **EC2**: Application servers
- **RDS**: PostgreSQL database
- **ElastiCache**: Redis cache
- **S3**: File storage
- **CloudFront**: CDN
- **Route 53**: DNS
- **ELB**: Load balancer

**Steps:**
1. Create RDS PostgreSQL instance
2. Create ElastiCache Redis cluster
3. Launch EC2 instances
4. Configure security groups
5. Deploy application (follow VPS steps)
6. Set up load balancer
7. Configure CloudFront CDN

#### 3.2 Azure Deployment

**Services:**
- **App Service**: Application hosting
- **Azure Database for PostgreSQL**
- **Azure Cache for Redis**
- **Blob Storage**: File storage
- **Azure CDN**
- **Application Gateway**

#### 3.3 Google Cloud Platform (GCP)

**Services:**
- **Cloud Run**: Containerized apps
- **Cloud SQL**: PostgreSQL
- **Memorystore**: Redis
- **Cloud Storage**: Files
- **Cloud CDN**
- **Cloud Load Balancing**

#### 3.4 Vercel (Frontend Only)

```bash
# Install Vercel CLI
npm i -g vercel

# Navigate to frontend
cd apps/frontend

# Deploy
vercel --prod
```

**Note:** Backend needs separate hosting (use Railway, Heroku, or traditional VPS)

## 🔒 Production Security Hardening

### 1. Environment Variables

```bash
# apps/backend/.env (Production)
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://user:password@db-server:5432/omnex_erp?sslmode=require
REDIS_URL=redis://redis-server:6379
JWT_SECRET=<64-character-random-string>
JWT_EXPIRES_IN=1h
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 2. Database Security

```sql
-- Create read-only user for reports
CREATE ROLE omnex_readonly WITH LOGIN PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE omnex_erp TO omnex_readonly;
GRANT USAGE ON SCHEMA public TO omnex_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO omnex_readonly;

-- Enable SSL
ALTER SYSTEM SET ssl = on;
```

### 3. Firewall Configuration

```bash
# UFW (Ubuntu)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable

# Allow specific IPs for database
sudo ufw allow from <your-ip> to any port 5432
```

### 4. Monitoring & Logging

#### PM2 Monitoring

```bash
# View logs
pm2 logs

# Monitor processes
pm2 monit

# Enable PM2 web dashboard
pm2 install pm2-server-monit
```

#### Application Logging

Configure Winston for production:

```typescript
// apps/backend/src/utils/logger.ts (Production config)
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

## 📊 Database Backup Strategy

### Automated Backups

```bash
# Create backup script
sudo nano /usr/local/bin/backup-omnex-db.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/omnex-erp"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="omnex_erp_$DATE.sql.gz"

mkdir -p $BACKUP_DIR
pg_dump -U omnex_user omnex_erp | gzip > "$BACKUP_DIR/$FILENAME"

# Delete backups older than 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: $FILENAME"
```

```bash
# Make executable
sudo chmod +x /usr/local/bin/backup-omnex-db.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-omnex-db.sh
```

### Restore from Backup

```bash
gunzip -c /var/backups/omnex-erp/omnex_erp_20250101_020000.sql.gz | psql -U omnex_user omnex_erp
```

## 📈 Performance Optimization

### 1. Database Indexing

```sql
-- Key indexes (already in schema.prisma)
CREATE INDEX idx_yarn_purchase_date ON yarn_purchases(purchase_date);
CREATE INDEX idx_sales_order_date ON sales_orders(order_date);
CREATE INDEX idx_ledger_entry_date ON ledger_entries(entry_date);
```

### 2. Redis Caching

```typescript
// Cache frequently accessed data
const cacheKey = `dashboard:stats:${userId}`;
await redis.set(cacheKey, JSON.stringify(stats), 'EX', 300); // 5 min
```

### 3. CDN for Static Assets

- Use Cloudflare, AWS CloudFront, or Azure CDN
- Enable image optimization
- Implement lazy loading

## 🔄 Update & Maintenance

### Zero-Downtime Deployment

```bash
# 1. Pull latest code
git pull origin main

# 2. Install dependencies
npm install --production

# 3. Run migrations
cd apps/backend
npm run db:migrate:deploy

# 4. Build applications
cd ../..
npm run build

# 5. Reload PM2 (zero downtime)
pm2 reload all
```

### Database Migration Strategy

```bash
# Always test migrations in staging first
# 1. Backup database
# 2. Run migration
# 3. Verify data integrity
# 4. If issues, rollback immediately
```

## 📞 Support & Monitoring

### Health Checks

Set up monitoring for:
- Backend API: `GET /health`
- Database connectivity
- Redis connectivity
- Disk space
- Memory usage
- CPU usage

### Recommended Tools

- **Uptime Monitoring:** UptimeRobot, Pingdom
- **Error Tracking:** Sentry, Rollbar
- **Performance Monitoring:** New Relic, Datadog
- **Log Management:** Loggly, Papertrail

---

**🎉 Your Omnex Apparel ERP is now production-ready!**

For support, contact: support@omnexapparel.com

