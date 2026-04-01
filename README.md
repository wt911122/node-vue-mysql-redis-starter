# Express + Vue Fullstack Starter

Node.js fullstack starter with:
- API: Express + TypeScript + Prisma
- DB: MySQL
- Cache: Redis (cache-aside)
- Web: Vite + Vue 3 + TypeScript

## Project Structure

- `apps/api`: backend API service
- `apps/web`: frontend app
- `infra/docker-compose.yml`: MySQL and Redis for local development

## Quick Start

1. Install dependencies:

```bash
npm install
npm install --workspace apps/api
npm install --workspace apps/web
```

2. Start MySQL and Redis:

```bash
npm run infra:up
```

3. Configure env files:

```bash
cp .env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

4. Run Prisma migration and generate client:

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
```

5. Run API and web:

```bash
# in root
npm run dev
```

- API: `http://localhost:3001`
- Web: `http://localhost:5173`

## API Endpoints

- `GET /health`: checks MySQL and Redis
- `GET /api/v1/todos`: list todos (with Redis cache)
- `GET /api/v1/todos/:id`: todo detail (with Redis cache)
- `POST /api/v1/todos`: create todo
- `PUT /api/v1/todos/:id`: update todo
- `DELETE /api/v1/todos/:id`: delete todo

## Useful Commands

- `npm run dev:api`: API dev server only
- `npm run dev:web`: web dev server only
- `npm run build`: build both projects
- `npm run infra:up`: start MySQL and Redis
- `npm run infra:down`: stop MySQL and Redis
