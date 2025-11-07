import { useState, useEffect } from 'react';
import { RefreshCw, TrendingUp, Activity, AlertTriangle, Layers, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, MetricsResponse, ForecastResponse, DowntimeRisk } from '../services/api';
import { KPICard } from '../components/KPICard';
import { ForecastChart } from '../components/ForecastChart';
import { DowntimeRiskTable } from '../components/DowntimeRiskTable';

export function Dashboard() {
  const [horizon, setHorizon] = useState(7);
  const [threshold, setThreshold] = useState(15);
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [forecastData, setForecastData] = useState<ForecastResponse | null>(null);
  const [risks, setRisks] = useState<DowntimeRisk[]>([]);
  const [exportChart, setExportChart] = useState<(() => void) | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [metricsData, forecast, risksData] = await Promise.all([
        api.getMetrics(),
        api.getForecast(horizon),
        api.getDowntimeRisks(horizon),
      ]);

      setMetrics(metricsData);
      setForecastData(forecast);
      setRisks(risksData);
      toast.success('Data refreshed successfully');
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to load data. Please ensure the model is trained.';
      toast.error(errorMsg);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [horizon]);

  const exportRiskCSV = () => {
    if (!risks || risks.length === 0) {
      toast.error('No risk flags to export');
      return;
    }

    const csv = [
      ['Date', 'Forecast', 'Drop %', 'Level'].join(','),
      ...risks.map(r => [r.date, r.forecast_value.toFixed(2), r.expected_drop.toFixed(2), r.risk_level].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `downtime_risks_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Risk data exported successfully');
  };

  const filteredRisks = risks.filter(r => r.expected_drop >= threshold);

  // Convert forecast data to chart format
  const chartHistory = forecastData ? forecastData.dates.slice(0, forecastData.historical.length).map((date, idx) => ({
    date,
    value: forecastData.historical[idx]
  })) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Production Forecast Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Monitor production predictions and downtime risks
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
              Horizon:
            </label>
            <select
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
              Threshold:
            </label>
            <input
              type="range"
              min="5"
              max="40"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300 w-12">
              {threshold}%
            </span>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="MAE"
          value={metrics?.mae.toFixed(4) || '—'}
          icon={<Activity className="w-8 h-8" />}
        />
        <KPICard
          title="RMSE"
          value={metrics?.rmse.toFixed(4) || '—'}
          icon={<TrendingUp className="w-8 h-8" />}
        />
        <KPICard
          title="MAPE"
          value={metrics?.mape ? `${metrics.mape.toFixed(2)}%` : '—'}
          icon={<AlertTriangle className="w-8 h-8" />}
        />
        <KPICard
          title="ARIMA Order"
          value={metrics?.model_order || '—'}
          icon={<Layers className="w-8 h-8" />}
        />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Production Forecast
          </h2>
          {exportChart && (
            <button
              onClick={() => {
                exportChart();
                toast.success('Chart exported successfully');
              }}
              className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export PNG
            </button>
          )}
        </div>
        {forecastData ? (
          <ForecastChart
            history={chartHistory}
            forecast={forecastData.forecast}
            lower={forecastData.lower_bound}
            upper={forecastData.upper_bound}
            onChartReady={setExportChart}
          />
        ) : (
          <div className="h-96 flex items-center justify-center text-gray-500 dark:text-gray-400">
            {loading ? 'Loading chart data...' : 'No forecast data available. Train a model first.'}
          </div>
        )}
      </div>

      {filteredRisks.length > 0 && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Downtime Risk Flags
            </h2>
            <button
              onClick={exportRiskCSV}
              className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
          <DowntimeRiskTable risks={filteredRisks} />
        </div>
      )}
    </div>
  );
}
