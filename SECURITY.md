
# Security Policy

## Security Practices

This project includes several security measures:

- Environment-based configuration for sensitive settings.
- Protection against repeated admin login failures.
- Security headers and Content Security Policy.
- Input validation and request rate limiting.
- Honeypot protection for public forms.
- Restricted access to administrative features.

## Sensitive Files

The following files and data must never be committed to a public repository:

- `.env`
- `db.sqlite3`
- Private company data and product spreadsheets.
- Production credentials and API keys.
- Private company assets.

## Deployment Recommendations

Before deploying:

1. Set `DEBUG=False`.
2. Use a strong, unique `SECRET_KEY`.
3. Configure `ALLOWED_HOSTS` for the production domain.
4. Use environment variables for credentials.
5. Use a secure production database.
6. Create strong admin passwords.
7. Keep project dependencies updated.
8. Back up production data regularly.

## Reporting a Security Issue

For security concerns related to this project, please contact the repository owner privately.
