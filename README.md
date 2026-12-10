# NutriTrack

A web-based child nutrition record management system built using React, Node.js, Express, and Supabase PostgreSQL.

## Live Application

- **Frontend:** https://nutritrack-client.vercel.app/
- **Backend API:** https://nutritrack-omis.vercel.app/

## Technologies Used

- React (Vite)
- Node.js
- Express.js
- PostgreSQL
- Supabase
- pg (node-postgres)
- Vercel
- GitHub

## Main Features

- View child records
- Search and filter child records
- View individual child information
- Add new child records
- Edit existing child records
- Delete child records with confirmation
- Select barangay from a lookup dropdown

## Database Structure

The project uses Supabase PostgreSQL.

Database tables:

1. barangay
2. user_account
3. child
4. guardian
5. child_guardian
6. nutrition_status
7. assessment
8. measurement
9. feeding_program
10. feeding_attendance
11. follow_up

The `child` table is the main CRUD table. The `barangay` table is used as a lookup table.

### Database Files

- `Database/db_project.sql` – Original database export.
- `Database/supabase_schema.sql` – PostgreSQL schema converted for Supabase.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/children` | Get all children |
| GET | `/api/children/:id` | Get one child |
| POST | `/api/children` | Add a child |
| PUT | `/api/children/:id` | Update a child |
| DELETE | `/api/children/:id` | Delete a child |
| GET | `/api/barangays` | Get barangay lookup records |
| GET | `/api/test-db` | Test database connection |

## Project Structure

```text
NutriTrack2.0/
├── Client/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── Server/
│   ├── index.js
│   └── package.json
├── Database/
│   ├── db_project.sql
│   └── supabase_schema.sql
├── .gitignore
└── README.md
```

## Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/hiitsmecob-glitch/Nutritrack.git
cd Nutritrack
```

### 2. Set up the backend

```bash
cd Server
npm install
```

Create a `.env` file inside the `Server` folder:

```env
DATABASE_URL=your_supabase_connection_string
CLIENT_URL=http://localhost:5173
PORT=5000
```

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open another terminal:

```bash
cd Client
npm install
```

Create a `.env` file inside the `Client` folder:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Deployment

The frontend and backend are deployed separately using Vercel. Supabase PostgreSQL is used as the hosted database.

## Changes from the Database Project

The original database structure was converted from MySQL to PostgreSQL for Supabase compatibility.

The following adjustments were made:

- MySQL data types and syntax were converted to PostgreSQL equivalents.
- The `child` table uses `child_record_id` as an auto-incrementing primary key for CRUD operations.
- The original `child_id` UUID was retained as a unique identifier for existing relationships.
- UUID columns were converted to PostgreSQL UUID data types.
- Foreign key relationships were retained and adapted to the PostgreSQL schema.
- Row Level Security (RLS) was enabled on the database tables.

The original database export is preserved in `Database/db_project.sql`, while the converted schema is saved in `Database/supabase_schema.sql`.

## Security

- Database credentials are stored in environment variables.
- Environment files containing secrets should not be committed to GitHub.
- SQL queries use parameterized statements.

## CRUD Testing

The deployed application was tested for all four CRUD operations:

- Create – Passed
- Read – Passed
- Update – Passed
- Delete – Passed
