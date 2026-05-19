# Feedback App

A simple, fast, and secure feedback collection system built with Node.js, Express, and SQLite.

## Features

- **Fast and Lightweight**: Uses Node.js and SQLite (with WAL mode enabled).
- **Secure**: Includes security headers (Helmet), CSP, XSS sanitization, rate limiting, and honey-pot spam protection.
- **Dockerized**: Easy to deploy with Docker and Docker Compose.
- **Link Support**: Allows links in feedback but limits them to prevent spam dumps.
- **Dynamic Admin Password**: Stored in the database and changeable via the admin panel or SSH.
- **Persistent Sessions**: Uses file-based session store to keep you logged in across container restarts.

## Prerequisites

- Docker and Docker Compose
- Nginx (if used as a reverse proxy, configuration provided in parent directory)

## Quick Start (Docker)

1. Clone the repository (or copy files).
2. Review Environment Variables in `docker-compose.yml` (located in the parent directory in your current setup, or create one for this specific app):
   - `SESSION_SECRET`: Change this to a secure random string.
   - `RATE_LIMIT_PER_HOUR`: Maximum submissions per IP per hour.
   - `MIN_FILL_TIME`: Minimum time (in seconds) required to fill the form (bot protection).

3. Build and Run:
   ```bash
   docker compose up -d --build
   ```

## Admin Panel

- Access the admin panel at `https://your-domain.com/admin` (or `/admin/login`).
- **Default Password**: `adminfeedback`
- **Important**: Change the default password immediately after your first login using the form in the admin panel.

## Password Management via SSH

If you lose access or want to change the password without using the web interface, you can use the provided script on the host machine:

```bash
./change_password.sh <new_password>
```

## Project Structure

- `index.js`: Main entry point and configuration.
- `routes/`: Express routes for API and Admin panel.
- `config/db.js`: SQLite database initialization and migrations.
- `utils/helpers.js`: Helper functions (spam check, IP detection).
- `views/`: EJS templates for the admin panel.
- `data/`: (Ignored in Git) Persistent database and sessions folder.

## License

MIT
