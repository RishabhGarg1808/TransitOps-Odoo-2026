const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting TransitOps development environment...');

// Helper to run commands synchronously and inherit stdio
function runCmd(cmd, options = {}) {
  try {
    execSync(cmd, { stdio: 'inherit', shell: true, ...options });
    return true;
  } catch (err) {
    return false;
  }
}

// Read database URL from server/.env to determine if we need local Docker DB
let databaseUrl = '';
try {
  const envContent = fs.readFileSync(path.join(__dirname, 'server', '.env'), 'utf8');
  const match = envContent.match(/DATABASE_URL=["']?([^"'\n\r#]+)/);
  if (match) {
    databaseUrl = match[1].trim();
  }
} catch (e) {
  // If .env doesn't exist, we will assume local database
}

const isLocalDb = !databaseUrl || databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');

let dockerStarted = false;

if (isLocalDb) {
  // 1. Start database container
  console.log('🐳 Starting local PostgreSQL container...');
  dockerStarted = runCmd('docker compose up -d');
  if (!dockerStarted) {
    console.log('⚠️  Docker is not installed or not running. Please make sure PostgreSQL is running on port 5432.');
  }
} else {
  console.log('☁️  Using external database (Neon/Cloud). Skipping local PostgreSQL container startup.');
}

// 2. Install dependencies
console.log('📦 Installing dependencies...');
runCmd('npm install');

// 3. Wait for Database to become ready
if (isLocalDb) {
  if (dockerStarted) {
    console.log('⏳ Waiting for PostgreSQL container to be ready...');
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        execSync('docker exec transitops-postgres pg_isready -U postgres', { stdio: 'ignore' });
        ready = true;
        break;
      } catch (e) {
        process.stdout.write('.');
        execSync('node -e "setTimeout(() => {}, 1000)"');
      }
    }
    if (ready) {
      console.log('\n✅ Database container is ready.');
    } else {
      console.log('\n⚠️  Database container check timed out, continuing anyway...');
    }
  } else {
    console.log('⏳ Sleeping 5 seconds for local PostgreSQL connection...');
    execSync('node -e "setTimeout(() => {}, 5000)"');
  }
} else {
  console.log('✅ External database configured.');
}

// 4. Compile shared package
console.log('📦 Building shared package...');
runCmd('npm run build -w shared');

// 5. Run Prisma migrations
console.log('🗄️ Running Prisma migrations...');
runCmd('npx prisma migrate dev --name init --schema=server/prisma/schema.prisma');

// 6. Seed the database
console.log('🌱 Seeding database...');
runCmd('npm run db:seed -w server');

// 7. Start application
console.log('🎉 Setup complete! Starting client & server applications...');
const devProcess = spawn('npm', ['run', 'dev'], { stdio: 'inherit', shell: true });

devProcess.on('error', (err) => {
  console.error('Failed to start dev process:', err);
});
