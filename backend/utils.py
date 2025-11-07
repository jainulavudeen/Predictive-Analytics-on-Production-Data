import pandas as pd
import numpy as np
import joblib
import os
from datetime import datetime, timedelta
from pmdarima import auto_arima
from sklearn.metrics import mean_absolute_error, mean_squared_error
import warnings
warnings.filterwarnings('ignore')

MODEL_FOLDER = 'models'
MODEL_PATH = os.path.join(MODEL_FOLDER, 'latest.pkl')
METADATA_PATH = os.path.join(MODEL_FOLDER, 'metadata.pkl')

def process_csv(filepath):
    """
    Process CSV file: infer date and output columns, resample to daily, interpolate missing days
    Returns: DataFrame with 'date' and 'output' columns
    """
    # Read CSV
    df = pd.read_csv(filepath)
    
    # Find date column
    date_col = None
    for col in df.columns:
        if df[col].dtype == 'object':
            try:
                pd.to_datetime(df[col].iloc[0])
                date_col = col
                break
            except:
                continue
    
    if date_col is None:
        # Try common date column names
        for name in ['date', 'Date', 'DATE', 'time', 'Time', 'TIME', 'timestamp', 'Timestamp']:
            if name in df.columns:
                date_col = name
                break
    
    if date_col is None:
        raise ValueError("Could not infer a date column")
    
    # Parse dates
    df[date_col] = pd.to_datetime(df[date_col], errors='coerce')
    df = df.dropna(subset=[date_col])
    
    # Find output column
    output_col = None
    if 'output' in df.columns:
        output_col = 'output'
    else:
        # Find first numeric column that's not the date column
        for col in df.columns:
            if col != date_col and pd.api.types.is_numeric_dtype(df[col]):
                output_col = col
                break
    
    if output_col is None:
        raise ValueError("No numeric 'output' column found")
    
    # Create processed dataframe
    processed_df = pd.DataFrame({
        'date': df[date_col],
        'output': pd.to_numeric(df[output_col], errors='coerce')
    }).dropna()
    
    # Set date as index
    processed_df.set_index('date', inplace=True)
    
    # Resample to daily
    processed_df = processed_df.resample('D').mean()
    
    # Interpolate missing days (both ends)
    processed_df['output'] = processed_df['output'].interpolate(method='linear')
    
    # Fill any remaining NaNs with forward fill then backward fill
    processed_df['output'] = processed_df['output'].ffill().bfill()
    
    # Reset index
    processed_df.reset_index(inplace=True)
    
    return processed_df

def train_arima_model(filepath):
    """
    Train ARIMA/SARIMA model from CSV file
    Returns: dict with message, metrics, and order
    """
    # Process CSV
    df = process_csv(filepath)
    
    # Validate minimum length
    if len(df) < 30:
        raise ValueError("Time series is too short (<30 points)")
    
    # Prepare data
    ts = df['output'].values
    
    # Split: last 20% = validation
    split_idx = int(len(ts) * 0.8)
    train_data = ts[:split_idx]
    val_data = ts[split_idx:]
    
    # Train model with auto_arima
    model = auto_arima(
        train_data,
        seasonal=True,
        m=7,  # Weekly seasonality
        stepwise=True,
        max_p=5,
        max_q=5,
        max_P=3,
        max_Q=3,
        max_d=2,
        max_D=2,
        information_criterion='aic',
        suppress_warnings=True,
        error_action='ignore'
    )
    
    # Validate on validation set
    forecast_val = model.predict(n_periods=len(val_data))
    
    # Calculate metrics
    mae = mean_absolute_error(val_data, forecast_val)
    rmse = np.sqrt(mean_squared_error(val_data, forecast_val))
    mape = np.mean(np.abs((val_data - forecast_val) / (val_data + 1e-10))) * 100
    
    # Get model order
    order = model.order
    seasonal_order = model.seasonal_order
    
    # Refit model on full dataset for production use
    final_model = auto_arima(
        ts,
        seasonal=True,
        m=7,
        stepwise=True,
        max_p=5,
        max_q=5,
        max_P=3,
        max_Q=3,
        max_d=2,
        max_D=2,
        information_criterion='aic',
        suppress_warnings=True,
        error_action='ignore',
        start_p=order[0],
        start_q=order[2],
        start_P=seasonal_order[0],
        start_Q=seasonal_order[2],
        d=order[1],
        D=seasonal_order[1]
    )
    
    # Save model
    os.makedirs(MODEL_FOLDER, exist_ok=True)
    joblib.dump(final_model, MODEL_PATH)
    
    # Save metadata (including full history for forecast)
    metadata = {
        'metrics': {
            'MAE': float(mae),
            'RMSE': float(rmse),
            'MAPE': float(mape)
        },
        'order': {
            'order': order,
            'seasonal_order': seasonal_order
        },
        'history': {
            'dates': df['date'].dt.strftime('%Y-%m-%d').tolist(),
            'values': df['output'].tolist()
        }
    }
    joblib.dump(metadata, METADATA_PATH)
    
    return {
        'message': 'Model trained successfully',
        'metrics': {
            'MAE': float(mae),
            'RMSE': float(rmse),
            'MAPE': float(mape)
        },
        'order': {
            'order': order,
            'seasonal_order': seasonal_order
        }
    }

def generate_forecast(horizon):
    """
    Generate forecast for specified horizon
    Returns: dict with history, forecast, lower, upper, risk_flags
    """
    # Load model and metadata
    if not os.path.exists(MODEL_PATH) or not os.path.exists(METADATA_PATH):
        raise ValueError("Model not found. Please train a model first.")
    
    model = joblib.load(MODEL_PATH)
    metadata = joblib.load(METADATA_PATH)
    
    # Get history
    history_dates = metadata['history']['dates']
    history_values = metadata['history']['values']
    
    # Generate forecast
    forecast = model.predict(n_periods=horizon)
    
    # Get confidence intervals (95%)
    conf_int = model.predict(n_periods=horizon, return_conf_int=True, alpha=0.05)
    lower = conf_int[1][:, 0]
    upper = conf_int[1][:, 1]
    
    # Generate forecast dates
    last_date = pd.to_datetime(history_dates[-1])
    forecast_dates = [(last_date + timedelta(days=i+1)).strftime('%Y-%m-%d') for i in range(horizon)]
    
    # Calculate risk flags
    risk_flags = calculate_risk_flags(history_values, forecast_dates, forecast.tolist())
    
    return {
        'history': [
            {'date': date, 'value': float(value)}
            for date, value in zip(history_dates, history_values)
        ],
        'forecast': [float(x) for x in forecast],
        'lower': [float(x) for x in lower],
        'upper': [float(x) for x in upper],
        'risk_flags': risk_flags
    }

def calculate_risk_flags(history, forecast_dates, forecast_values, threshold=0.15):
    """
    Calculate downtime risk flags
    Rolling baseline = 14-day median of history
    Flag if forecast < (1 - threshold) * baseline
    """
    if len(history) < 14:
        return []
    
    # Calculate rolling baseline (14-day median)
    baseline = np.median(history[-14:])
    
    risk_flags = []
    for date, forecast_val in zip(forecast_dates, forecast_values):
        if forecast_val < (1 - threshold) * baseline:
            expected_drop_pct = ((baseline - forecast_val) / baseline) * 100
            risk_flags.append({
                'date': date,
                'forecast': float(forecast_val),
                'expected_drop_pct': float(expected_drop_pct)
            })
    
    return risk_flags

def load_model_metadata():
    """Load model metadata"""
    if not os.path.exists(METADATA_PATH):
        return None
    return joblib.load(METADATA_PATH)

def validate_horizon(horizon):
    """Validate forecast horizon"""
    if horizon is None:
        return "Horizon parameter 'h' is required"
    if not isinstance(horizon, int):
        return "Horizon must be an integer"
    if horizon < 1 or horizon > 60:
        return "Horizon must be between 1 and 60"
    return None

