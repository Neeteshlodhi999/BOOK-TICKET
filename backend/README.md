# Book Ticket Backend — Module 1

This is the separate Java 21 and Spring Boot backend foundation. It provides a health endpoint, MySQL connection configuration, and the Module 2 JPA entity and repository layer. Authentication, JWT, REST APIs, and frontend integration are intentionally deferred to later modules.

## Module 2 database schema

With `spring.jpa.hibernate.ddl-auto=update`, development startup creates or updates these tables:

- `users` — support users with a unique email and `ADMIN` or `AGENT` role
- `tickets` — ticket details, requester, optional assigned agent, status, and priority
- `comments` — ticket conversation entries written by a user
- `ticket_activities` — audit history tied to a ticket and user

The entity model uses unidirectional many-to-one relationships. REST APIs will use DTOs in a later module, so entities are never exposed directly.

## Module 3 authentication

`POST /api/auth/register` creates an `AGENT` account only. It accepts `fullName`, `email`, and `password`; the password is stored with BCrypt and is never returned.

`POST /api/auth/login` accepts `email` and `password` and returns a Bearer JWT, expiration, and safe account fields. All non-public routes require a valid Bearer token. Routes under `/api/admin/**` require the `ADMIN` role.

Set `JWT_SECRET` to a Base64-encoded value that decodes to at least 32 random bytes before starting the application. Public registration cannot create administrators.

## Module 4 tickets

Authenticated ticket endpoints are available at `/api/tickets`. Administrators can create, list, edit, delete, assign, and update every ticket. Agents see and update only tickets assigned to them; they cannot create, delete, or assign tickets. Ticket responses are DTOs and never expose entity objects or password hashes.

## Prerequisites

- Java 21
- Maven 3.9 or newer
- MySQL 8 or newer

## Create the database

Connect to MySQL and run:

```sql
CREATE DATABASE book_ticket_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Use `.env.example` as a private reference for your values. Spring Boot does not load a `.env` file by itself, so set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in your shell or VS Code launch configuration.

Example for PowerShell:

```powershell
$env:DB_URL = 'jdbc:mysql://localhost:3306/book_ticket_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
$env:DB_USERNAME = 'root'
$env:DB_PASSWORD = 'your-password'
mvn spring-boot:run
```

## Verify

With the application running, request:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Expected response:

```json
{
  "status": "UP",
  "application": "Book Ticket Backend"
}
```
