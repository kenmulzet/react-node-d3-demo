# Interactive Data Visualization

**A full-stack interactive scatterplot application built with React, D3.js, Node.js, Express, and SQLite.**

This project combines interactive data visualization, REST API development, persistent database storage, and statistical analysis in a single application.

Users can explore a dataset, add and delete observations, adjust the visualization's scale, and display an ordinary least-squares regression line with its equation and coefficient of determination (R²).

## Features

### Interactive Data Visualization
- Scatterplot rendered using D3.js within a React application.
- Automatic axis scaling based on the dataset.
- Zoom In, Zoom Out, and Reset Zoom controls.
- Interactive tooltips displaying point coordinates.
- Point selection and visual highlighting.

### Data Management
- Load observations from the backend through a REST API.
- Add observations by clicking directly on the scatterplot or using the Add Point button.
- Delete selected observations.
- Clear the visualization without deleting database records.
- Persist additions and deletions in SQLite.

### Statistical Analysis
- Ordinary least-squares linear regression calculated in JavaScript.
- Dynamic regression line rendered using D3.js.
- Regression equation showing the fitted slope and intercept.
- Coefficient of determination (R²) measuring goodness of fit.
- Show/Hide Regression control.
- Automatic recalculation when the dataset changes.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, JavaScript, Vite |
| Visualization | D3.js, SVG |
| Backend | Node.js, Express |
| Database | SQLite |
| API | REST, JSON |
| Statistical analysis | JavaScript, ordinary least squares |

## Architecture

```text
React + D3.js
    |
    | HTTP / JSON
    v
Node.js + Express
    |
    | SQL
    v
SQLite Database
```

The frontend manages interactive visualization and user actions. The Express backend exposes REST endpoints for data retrieval and modification. SQLite provides persistent storage.

Regression calculations are performed client-side, allowing the visualization and statistical results to update immediately as observations change.

## REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/points` | Retrieve observations |
| POST | `/api/points` | Add an observation |
| DELETE | `/api/points/:id` | Delete an observation |

The GET endpoint also supports an optional `limit` query parameter.

Example observation:

```json
{
  "id": "7d8a9e6b-5d42-4f14-8d62-6b9321d4a201",
  "x": 42.7,
  "y": 51.3
}
```

## Running Locally

### Prerequisites

- Node.js and npm
- A modern web browser

### 1. Install backend dependencies

```bash
cd backend
npm install
```

### 2. Initialize the database

The application uses SQLite, so no external database server is required.

If the repository includes the generated dataset CSV, import it with:

```bash
node import_data.js
```

### 3. Start the backend

```bash
node server.js
```

The API runs at:

`http://localhost:3001`

### 4. Install and start the frontend

From the frontend directory containing the Vite application:

```bash
npm install
npm run dev
```

Open the URL displayed by Vite, typically:

`http://localhost:5173`

The application automatically loads the dataset when the page opens.

## Regression Analysis

The application implements simple linear regression using ordinary least squares.

For observations \((x_i,y_i)\), the fitted model is:

\[
\hat{y}=\beta_0+\beta_1x
\]

The slope is calculated as:

\[
\beta_1 =
\frac{\sum_i (x_i-\bar{x})(y_i-\bar{y})}
{\sum_i (x_i-\bar{x})^2}
\]

The intercept is:

\[
\beta_0=\bar{y}-\beta_1\bar{x}
\]

The coefficient of determination is calculated from the residual and total sums of squares:

\[
R^2=1-\frac{SS_{\mathrm{res}}}{SS_{\mathrm{tot}}}
\]

The regression line and statistics update automatically as observations are added or removed.

## Design Considerations

- **Separation of concerns:** React/D3 handles presentation and interaction; Express handles API requests; SQLite handles persistence.
- **Data integrity:** API input validation prevents