# Book Ticket Backend

Java 21 and Spring Boot REST API for Book Ticket. The backend uses Spring Security with JWT, BCrypt password hashing, Spring Data JPA, Hibernate, and MySQL. The project root README contains complete application startup and API instructions.

## Database and environment

Create the database in MySQL:

```sql
CREATE DATABASE book_ticket_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Set these environment variables before starting the app. Spring Boot does not load `.env` files automatically:

- `DB_URL` — JDBC URL for `book_ticket_db`
- `DB_USERNAME` — MySQL account
- `DB_PASSWORD` — MySQL password
- `JWT_SECRET` — Base64 value that decodes to at least 32 random bytes

## Run and verify

From this folder:

```powershell
mvn spring-boot:run
mvn test
```

The health endpoint is `GET http://localhost:8080/api/health`. Swagger UI is at `http://localhost:8080/swagger-ui/index.html`, and OpenAPI JSON is at `http://localhost:8080/v3/api-docs`.
