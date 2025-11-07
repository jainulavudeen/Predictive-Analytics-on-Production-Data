# Production Forecasting Web App

A full-stack web application for production forecasting using ARIMA/SARIMA time series models. Upload historical production data, train a forecasting model, and visualize predictions with downtime risk analysis.

## Features

- **CSV Upload & Processing**: Automatic date and output column detection, daily resampling, and missing data interpolation
- **ARIMA/SARIMA Modeling**: Automatic model selection with weekly seasonality (m=7)
- **Interactive Dashboard**: Real-time forecast visualization with 95% confidence intervals
- **Downtime Risk Analysis**: Automatic flagging of production drops with severity levels
- **Export Capabilities**: Export charts as PNG and risk data as CSV
- **Dark Mode**: Full dark mode support with persistent preferences
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

## Project Structure

```
PREDD/
├── backend/          # Flask API server
│   ├── app.py       # Flask application and endpoints
│   ├── utils.py     # Data processing and model training logic
│   ├── requirements.txt
│   ├── models/      # Saved model files (gitignored)
│   └── uploads/     # Temporary upload directory (gitignored)
├── src/             # React frontend
│   ├── components/  # Reusable UI components
│   ├── pages/       # Page components
│   └── services/    # API service layer
└── package.json     # Frontend dependencies
```

## Backend Setup

### Prerequisites

- Python 3.10 or higher
- pip

### Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
```

3. Activate the virtual environment:
```bash
# On macOS/Linux:
source venv/bin/activate

# On Windows:
venv\Scripts\activate
```

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Run the Flask server:
```bash
python app.py
```

The backend will start on `http://127.0.0.1:5000`

## Frontend Setup

### Prerequisites

- Node.js 16+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```env
VITE_API_BASE_URL=http://127.0.0.1:5000
```

3. Start the development server:
```bash
npm run dev
```

The frontend will start on `http://localhost:5173` (or another port if 5173 is busy)

## Usage

1. **Train a Model**:
   - Navigate to the "Train Model" page
   - Upload a CSV file with date and production output columns
   - Click "Train Model" and wait for training to complete
   - View model performance metrics

2. **View Forecasts**:
   - Go to the Dashboard
   - Select forecast horizon (7, 14, or 30 days)
   - Adjust risk threshold slider (5-40%)
   - View forecast chart with confidence intervals
   - Review downtime risk flags

3. **Export Data**:
   - Click "Export PNG" to save the forecast chart
   - Click "Export CSV" to download risk flags data

## CSV Format

Your CSV file should contain:

- **Date column**: Any parseable date format (e.g., `YYYY-MM-DD`, `MM/DD/YYYY`)
- **Output column**: Numeric production values

Example:
```csv
date,output
2024-01-01,100.5
2024-01-02,102.3
2024-01-03,98.7
...
```

**Minimum Requirements**: At least 30 data points for reliable model training.

## API Endpoints

### POST `/train`
Upload CSV file to train ARIMA model.

**Request**: Multipart form data with `file` field

**Response**:
```json
{
  "message": "Model trained successfully",
  "metrics": {
    "MAE": 5.23,
    "RMSE": 6.45,
    "MAPE": 3.21
  },
  "order": {
    "order": [1, 1, 1],
    "seasonal_order": [1, 1, 1, 7]
  }
}
```

### GET `/forecast?h=<horizon>`
Get forecast for specified horizon (1-60 days).

**Response**:
```json
{
  "history": [
    {"date": "2024-01-01", "value": 100.5},
    ...
  ],
  "forecast": [105.2, 106.1, ...],
  "lower": [98.5, 99.2, ...],
  "upper": [111.9, 113.0, ...],
  "risk_flags": [
    {
      "date": "2024-02-01",
      "forecast": 85.3,
      "expected_drop_pct": 18.5
    }
  ]
}
```

### GET `/metrics`
Get model metrics and order.

**Response**:
```json
{
  "metrics": {
    "MAE": 5.23,
    "RMSE": 6.45,
    "MAPE": 3.21
  },
  "order": {
    "order": [1, 1, 1],
    "seasonal_order": [1, 1, 1, 7]
  }
}
```

## Troubleshooting

### CORS Errors

If you encounter CORS errors:
- Ensure Flask-CORS is installed: `pip install flask-cors`
- The backend already includes CORS configuration for local development

### Model Training Fails

Common issues:
- **"Time series is too short"**: Provide at least 30 data points
- **"Could not infer a date column"**: Ensure your CSV has a date column with parseable dates
- **"No numeric 'output' column found"**: Ensure at least one numeric column exists

### pmdarima Installation Issues

If `pmdarima` fails to install:
- On macOS: `brew install gcc` (if needed)
- On Linux: `sudo apt-get install build-essential python3-dev`
- Try: `pip install --upgrade pip setuptools wheel` then `pip install pmdarima`

### Node Version Issues

If you encounter Node version errors:
- Use Node.js 16 or higher
- Consider using `nvm` to manage Node versions: `nvm install 18 && nvm use 18`

## Technologies Used

**Backend**:
- Flask (Python web framework)
- pmdarima (ARIMA model selection)
- pandas (Data processing)
- scikit-learn (Metrics calculation)
- joblib (Model persistence)

**Frontend**:
- React 18 (UI framework)
- Vite (Build tool)
- TypeScript (Type safety)
- Tailwind CSS (Styling)
- Chart.js / react-chartjs-2 (Charts)
- react-hot-toast (Notifications)
- Lucide React (Icons)

## License

MIT License - feel free to use this project for your own purposes.

