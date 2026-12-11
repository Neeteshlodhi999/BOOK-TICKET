# Book Ticket

A responsive support workspace for a small customer service team. The dashboard includes live ticket metrics, weekly activity and priority charts, filters, sorting, pagination, bulk actions, and recent activity. Create, edit, assign, update, reply to, export, and delete tickets. Ticket and activity data persist in local storage; when the REST API is available, ticket changes also sync to PostgreSQL.

## Run locally

### Browser demo

Open `index.html` directly in a modern browser. All dashboard interactions work with local storage; the API status badge shows whether the app is also connected to PostgreSQL.

### API and PostgreSQL

Requirements: Node.js 22 or newer and PostgreSQL.

1. Create a PostgreSQL database named `book_ticket`.
2. Apply the schema and sample tickets from the project root:

   ```sh
   psql -d book_ticket -f db/schema.sql
   psql -d book_ticket -f db/seed.sql
   ```

3. Copy `.env.example` to `.env` and set `DATABASE_URL` for your database.
4. Install dependencies and start the server:

   ```sh
   npm install
   npm run dev
   ```

5. Open <http://localhost:3000>. The footer shows whether the API is connected.

To reset the seeded sample data, open the browser developer console and run:

```js
localStorage.removeItem('book-ticket-tickets');
localStorage.removeItem('book-ticket-activity');
location.reload();
```

## Features

- Four live metrics, a 7-day ticket activity chart, and priority distribution
- Search and combine status, priority, and category filters
- Sort by newest, oldest, priority, or subject; paginate and choose page size
- Select multiple tickets and bulk update status or priority, or delete with confirmation
- Create and edit tickets with validation; manage status, priority, category, and assignee
- Ticket details, conversation replies, deletion confirmation, activity log, and CSV export
- Responsive navigation, filters, tables, dialogs, charts, and toast notifications
- Local storage persistence with optional PostgreSQL API synchronization

## Files

- `index.html` — accessible page structure and dialogs
- `styles.css` — responsive interface styles
- `app.js` — sample data, ticket interactions, and local persistence
- `api.css` — connection indicator styling
- `server/server.js` — Express REST API and static file server
- `db/schema.sql` — PostgreSQL ticket and comment tables
- `db/seed.sql` — sample support tickets
- `.env.example` — local server configuration template

## Next steps

Add authentication and role-based access, audit history, service-level deadlines, and deployment.
