# Energy Dashboard

Angular frontend for the Energy Data Service. It shows the daily electricity production of Switzerland per energy source for the last 30 days as a chart and a table. All data comes from the FastAPI backend in this repository. The frontend never calls the external API directly.

## Requirements

* Node.js and npm
* The backend running on http://localhost:8000 (see the main README)

## Install

```bash
cd frontend
npm install
```

## Run

```bash
npm start
```

The dashboard runs on http://localhost:4200.

## Configuration

The backend URL is set as `apiUrl` in `src/environments/environment.development.ts` for local development and in `src/environments/environment.ts` for builds.

## Structure

* `src/app/services/energy-api.ts` handles all communication with the backend
* `src/app/models/production.ts` contains the TypeScript interfaces for the API response
* `src/app/app.ts`, `app.html`, `app.css` contain the dashboard with loading, error and empty states, chart, table and refresh button

## Notes

* The backend allows requests from http://localhost:4200 (CORS, configured in `app/main.py`).
* The interface is in German. Values like `Kernkraft` come unchanged from the source.
