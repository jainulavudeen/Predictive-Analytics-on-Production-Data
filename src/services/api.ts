const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000';

export interface TrainResponse {
  message: string;
  metrics: {
    MAE: number;
    RMSE: number;
    MAPE: number;
  };
  order: {
    order: [number, number, number];
    seasonal_order: [number, number, number, number];
  };
}

export interface ForecastResponse {
  dates: string[];
  historical: number[];
  forecast: number[];
  lower_bound: number[];
  upper_bound: number[];
}

export interface MetricsResponse {
  mae: number;
  rmse: number;
  mape: number;
  model_order: string;
}

export interface DowntimeRisk {
  date: string;
  forecast_value: number;
  expected_drop: number;
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
}

export interface ApiError {
  error: string;
}

export const api = {
  async trainModel(file: File): Promise<TrainResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/train`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error || 'Failed to train model');
    }

    return response.json();
  },

  async getMetrics(): Promise<MetricsResponse> {
    const response = await fetch(`${API_BASE_URL}/metrics`);

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error || 'Failed to fetch metrics');
    }

    return response.json();
  },

  async getForecast(horizon: number): Promise<ForecastResponse> {
    const response = await fetch(`${API_BASE_URL}/forecast?h=${horizon}`);

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error || 'Failed to fetch forecast');
    }

    return response.json();
  },

  async getDowntimeRisks(horizon: number): Promise<DowntimeRisk[]> {
    const response = await fetch(`${API_BASE_URL}/downtime-risks?h=${horizon}`);

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error || 'Failed to fetch downtime risks');
    }

    return response.json();
  },
};
