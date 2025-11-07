import { BookOpen, FileText, BarChart3, AlertCircle } from 'lucide-react';

export function About() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          About Production Forecasting
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Learn about data format, ARIMA modeling, and how to read the charts
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <FileText className="w-6 h-6 text-blue-500" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Data Format
            </h2>
          </div>
          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <p>
              Your CSV file must contain at least two columns:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Date column:</strong> Any parseable date format (e.g., YYYY-MM-DD, MM/DD/YYYY)</li>
              <li><strong>Output column:</strong> Numeric production values</li>
            </ul>
            <p className="mt-4">
              If your CSV doesn't have an "output" column, the system will automatically detect the first numeric column and use it as the production output.
            </p>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              <strong>Minimum requirements:</strong> At least 30 data points for reliable model training.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="w-6 h-6 text-green-500" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              ARIMA Basics
            </h2>
          </div>
          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <p>
              ARIMA (AutoRegressive Integrated Moving Average) is a time series forecasting model that captures:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>AR (AutoRegressive):</strong> Uses past values to predict future values</li>
              <li><strong>I (Integrated):</strong> Handles trends by differencing the data</li>
              <li><strong>MA (Moving Average):</strong> Uses past forecast errors</li>
            </ul>
            <p className="mt-4">
              This app uses <strong>SARIMA</strong> (Seasonal ARIMA) with weekly seasonality (m=7) to capture weekly patterns in production data.
            </p>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              The model order (p,d,q)(P,D,Q)m is automatically selected using AIC (Akaike Information Criterion) to find the best fit.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="w-6 h-6 text-purple-500" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Reading the Chart
            </h2>
          </div>
          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-0.5 bg-blue-500"></div>
                <span><strong>Blue solid line:</strong> Historical production data</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-0.5 bg-green-500 border-dashed border-t-2"></div>
                <span><strong>Green dashed line:</strong> Forecasted production</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-2 bg-gray-300"></div>
                <span><strong>Gray shaded area:</strong> 95% confidence interval</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-0.5 h-4 bg-yellow-500"></div>
                <span><strong>Yellow vertical line:</strong> Forecast start point</span>
              </div>
            </div>
            <p className="mt-4">
              The confidence interval shows the range where the actual production is likely to fall with 95% probability. Wider intervals indicate more uncertainty.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Downtime Risk Flags
            </h2>
          </div>
          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <p>
              Risk flags identify dates where production is forecasted to drop significantly below the baseline (14-day median).
            </p>
            <div className="space-y-2 mt-4">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded-full text-xs font-semibold">
                  Medium
                </span>
                <span>15-24% drop</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 rounded-full text-xs font-semibold">
                  High
                </span>
                <span>15-24% drop (amber)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-semibold">
                  Critical
                </span>
                <span>25%+ drop (red)</span>
              </div>
            </div>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              Use the threshold slider on the Dashboard to filter risk flags by minimum drop percentage.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
        <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
          Model Performance Metrics
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-blue-800 dark:text-blue-200">
          <div>
            <strong>MAE (Mean Absolute Error):</strong> Average absolute difference between predicted and actual values. Lower is better.
          </div>
          <div>
            <strong>RMSE (Root Mean Squared Error):</strong> Penalizes larger errors more. Lower is better.
          </div>
          <div>
            <strong>MAPE (Mean Absolute Percentage Error):</strong> Percentage error, useful for comparing across different scales. Lower is better.
          </div>
        </div>
      </div>
    </div>
  );
}
