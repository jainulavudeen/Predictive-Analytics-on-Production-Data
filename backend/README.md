# Backend README

## Setup

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
python app.py
```

Server runs on `http://127.0.0.1:5000`

## API Endpoints

- `POST /train` - Upload CSV and train ARIMA model
- `GET /forecast?h=<horizon>` - Get forecast (horizon: 1-60 days)
- `GET /metrics` - Get model metrics and order
- `GET /health` - Health check

## Directory Structure

- `app.py` - Flask application
- `utils.py` - Data processing and model training
- `models/` - Saved model files (auto-created)
- `uploads/` - Temporary upload directory (auto-created)

