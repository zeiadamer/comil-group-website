
# Comil Group — Bilingual Company Website

A bilingual (English/Arabic) company website built with a responsive frontend and a Django backend.

**Live Website:** https://comil-group-website.vercel.app/

## Project Overview

This project provides a digital platform for a company specializing in commercial kitchen and hospitality equipment.

It includes a product catalog, product details, quotation requests, contact forms, and an administration dashboard.

## Features

- Bilingual interface (English and Arabic).
- Responsive design for desktop, tablet, and mobile.
- Product catalog with categories and product details.
- Product search and filtering.
- Shopping cart and quotation requests.
- Contact form integration.
- Django REST-style JSON API.
- Django admin dashboard for managing products and requests.
- SEO-friendly product pages, sitemap, and robots.txt.
- Basic security protections and request rate limiting.

## Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript (Vanilla JS)
- Tailwind CSS

**Backend**
- Python
- Django
- SQLite / PostgreSQL support

**Tools**
- Git
- GitHub
- VS Code

## Project Structure

```text
├── config/       # Django project configuration
├── frontend/     # HTML, CSS, JavaScript
├── store/        # Backend models, views, APIs
├── tools/        # Development utilities
├── manage.py
└── requirements.txt
```

## Run Locally

1. Clone the repository:

   ```bash
   git clone https://github.com/zeiadamer/comil-group-website.git
   cd comil-group-website
   ```

2. Create and activate a virtual environment:

   ```bash
   python -m venv .venv
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Apply database migrations:

   ```bash
   python manage.py migrate
   ```

6. Start the development server:

   ```bash
   python manage.py runserver
   ```

7. Open:

   http://127.0.0.1:8000/

## Privacy Notice

Company-specific assets, product spreadsheets, local databases, environment files, and private configuration data are excluded from this repository.

Some original company images and catalog data are intentionally not included in this public portfolio version.

## Author

Developed as a full-stack web development project.
