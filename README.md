# Book Ticket

Book Ticket is a responsive support-management dashboard with a Vanilla JavaScript frontend and a Java 21 Spring Boot backend. The dashboard uses JWT authentication and MySQL as the source of truth for tickets, comments, activity history, search, pagination, and statistics.

## Local development

Requirements: Node.js 22+, Java 21, Maven, and MySQL 8+.

Create the MySQL database once:

```sql
CREATE DATABASE book_ticket_db;
```

Start the Spring Boot backend in one terminal:

```powershell
cd backend
$env:DB_URL='jdbc:mysql://localhost:3306/book_ticket_db?useSSL=false&serverTimezone=UTC'
$env:DB_USERNAME='your_mysql_user'
$env:DB_PASSWORD='your_mysql_password'
$env:JWT_SECRET='replace-with-a-base64-encoded-secret-of-at-least-32-bytes'
mvn spring-boot:run
```

The backend runs at `http://localhost:8080` and allows the frontend origins `http://localhost:3000` and `http://127.0.0.1:3000` by default.

Start the frontend in another terminal from the project root:

```powershell
npm install
npm start
```

Open <http://localhost:3000>. Register or sign in through the dashboard. The browser stores only the JWT and basic display identity in `sessionStorage`; ticket, comment, activity, and dashboard data are always requested from Spring Boot/MySQL.

To use a different backend address, set `window.BOOK_TICKET_API_BASE` before `app.js` loads. The default is `http://localhost:8080/api`.

## API documentation

- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- Health: `GET /api/health`

Swagger UI supports the Bearer JWT returned by login. Registration always creates an `AGENT`; provision `ADMIN` accounts through a trusted administrative process.

### API endpoints

- Authentication: `POST /api/auth/register`, `POST /api/auth/login`
- Tickets: `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/{ticketId}`, `PUT /api/tickets/{ticketId}`, `DELETE /api/tickets/{ticketId}`
- Ticket changes: `PATCH /api/tickets/{ticketId}/status`, `/priority`, `/assign`
- Ticket listing query parameters: `search`, `status`, `priority`, `category`, `assignedTo`, `requesterId`, `page`, `size`, `sortBy`, `sortDirection`
- Comments: `POST` and `GET /api/tickets/{ticketId}/comments`
- Activity history: `GET /api/tickets/{ticketId}/activity`
- Dashboard statistics: `GET /api/dashboard/statistics`

All ticket, comment, activity, and dashboard endpoints require a valid JWT. Agents only receive data for tickets assigned to them; administrators can access all tickets.

## Verification commands

Run from the project root:

```powershell
node --check app.js
```

Run backend compilation and tests from the `backend/` folder:

```powershell
mvn test
```

The repository currently has no automated test source files. The API and MySQL integration was also exercised with temporary records during final verification.

## Features

- JWT registration, login, logout, and session-expiration handling
- Ticket CRUD, status, priority, and permitted assignment controls
- Backend search, filters, sorting, pagination, and role-based ticket visibility
- Ticket comments and automatic activity history
- Dashboard counts, seven-day creation trend, priority breakdown, and recent activity
- Responsive SaaS dashboard with loading, error, empty, success, and confirmation states

## Project structure

- `index.html`, `styles.css`, `app.js` — frontend dashboard
- `backend/` — Spring Boot API, JPA entities, JWT security, services, and repositories
- `server/`, `db/` — preserved legacy Node.js/Express and PostgreSQL implementation; not used by the Spring Boot integration

Do not commit `.env` files. Configure the database and JWT secret through environment variables.
