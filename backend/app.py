from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import traceback
import pandas as pd
from datetime import datetime, timedelta
from werkzeug.utils import secure_filename
from utils import (
    process_csv,
    train_arima_model,
    generate_forecast,
    calculate_risk_flags,
    load_model_metadata,
    validate_horizon
)

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
MODEL_FOLDER = 'models'
ALLOWED_EXTENSIONS = {'csv'}

# Create directories if they don't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(MODEL_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/train', methods=['POST'])
def train():
    """Train ARIMA model from uploaded CSV file"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type. Please upload a CSV file.'}), 400
        
        # Save uploaded file
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)
        
        # Process CSV and train model
        try:
            result = train_arima_model(filepath)
            return jsonify(result), 200
        except ValueError as e:
            return jsonify({'error': str(e)}), 400
        except Exception as e:
            app.logger.error(f"Training error: {traceback.format_exc()}")
            return jsonify({'error': f'Model training failed: {str(e)}'}), 500
        finally:
            # Clean up uploaded file
            if os.path.exists(filepath):
                os.remove(filepath)
    
    except Exception as e:
        app.logger.error(f"Unexpected error: {traceback.format_exc()}")
        return jsonify({'error': f'Unexpected error: {str(e)}'}), 500

@app.route('/forecast', methods=['GET'])
def forecast():
    """Generate forecast for specified horizon"""
    try:
        horizon = request.args.get('h', type=int, default=7)

        # Validate horizon
        error_msg = validate_horizon(horizon)
        if error_msg:
            return jsonify({'error': error_msg}), 400

        # Check if model exists
        model_path = os.path.join(MODEL_FOLDER, 'latest.pkl')
        if not os.path.exists(model_path):
            return jsonify({'error': 'Train a model first'}), 400

        # Generate forecast
        try:
            result = generate_forecast(horizon)

            # Transform to expected format
            metadata = load_model_metadata()
            history_dates = metadata['history']['dates']
            history_values = metadata['history']['values']

            # Generate forecast dates
            last_date = pd.to_datetime(history_dates[-1])
            forecast_dates = [(last_date + timedelta(days=i+1)).strftime('%Y-%m-%d') for i in range(horizon)]

            return jsonify({
                'dates': history_dates + forecast_dates,
                'historical': history_values,
                'forecast': result['forecast'],
                'lower_bound': result['lower'],
                'upper_bound': result['upper']
            }), 200
        except Exception as e:
            app.logger.error(f"Forecast error: {traceback.format_exc()}")
            return jsonify({'error': f'Forecast generation failed: {str(e)}'}), 500

    except Exception as e:
        app.logger.error(f"Unexpected error: {traceback.format_exc()}")
        return jsonify({'error': f'Unexpected error: {str(e)}'}), 500

@app.route('/metrics', methods=['GET'])
def metrics():
    """Get model metrics and order"""
    try:
        metadata = load_model_metadata()
        if not metadata:
            return jsonify({'error': 'No model trained yet'}), 404

        return jsonify({
            'mae': metadata['metrics']['MAE'],
            'rmse': metadata['metrics']['RMSE'],
            'mape': metadata['metrics']['MAPE'],
            'model_order': f"{metadata['order']['order']} {metadata['order']['seasonal_order']}"
        }), 200

    except Exception as e:
        app.logger.error(f"Metrics error: {traceback.format_exc()}")
        return jsonify({'error': f'Failed to load metrics: {str(e)}'}), 500

@app.route('/downtime-risks', methods=['GET'])
def downtime_risks():
    """Get downtime risks for specified horizon"""
    try:
        horizon = request.args.get('h', type=int, default=7)

        # Validate horizon
        error_msg = validate_horizon(horizon)
        if error_msg:
            return jsonify({'error': error_msg}), 400

        # Check if model exists
        model_path = os.path.join(MODEL_FOLDER, 'latest.pkl')
        if not os.path.exists(model_path):
            return jsonify({'error': 'Train a model first'}), 400

        # Generate forecast to get risks
        try:
            forecast_result = generate_forecast(horizon)
            risks = forecast_result['risk_flags']

            # Transform to expected format
            formatted_risks = []
            for risk in risks:
                level = 'Low'
                if risk['expected_drop_pct'] > 20:
                    level = 'Critical'
                elif risk['expected_drop_pct'] > 15:
                    level = 'High'
                elif risk['expected_drop_pct'] > 10:
                    level = 'Medium'

                formatted_risks.append({
                    'date': risk['date'],
                    'forecast_value': risk['forecast'],
                    'expected_drop': risk['expected_drop_pct'],
                    'risk_level': level
                })

            return jsonify(formatted_risks), 200
        except Exception as e:
            app.logger.error(f"Risk calculation error: {traceback.format_exc()}")
            return jsonify({'error': f'Risk calculation failed: {str(e)}'}), 500

    except Exception as e:
        app.logger.error(f"Unexpected error: {traceback.format_exc()}")
        return jsonify({'error': f'Unexpected error: {str(e)}'}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok'}), 200

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)

