import { useRef, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

import { HistoryPoint } from '../services/api';

interface ForecastChartProps {
  history: HistoryPoint[];
  forecast: number[];
  lower: number[];
  upper: number[];
  onChartReady?: (exportFn: () => void) => void;
}

export function ForecastChart({
  history,
  forecast,
  lower,
  upper,
  onChartReady,
}: ForecastChartProps) {
  const chartRef = useRef<ChartJS<'line'>>(null);
  const historicalDates = history.map(h => h.date);
  const historicalValues = history.map(h => h.value);
  const historicalLength = historicalValues.length;

  // Generate forecast dates
  const lastDate = new Date(historicalDates[historicalLength - 1]);
  const forecastDates = Array.from({ length: forecast.length }, (_, i) => {
    const date = new Date(lastDate);
    date.setDate(date.getDate() + i + 1);
    return date.toISOString().split('T')[0];
  });

  const allDates = [...historicalDates, ...forecastDates];

  const data = {
    labels: allDates,
    datasets: [
      {
        label: 'Historical Production',
        data: [...historicalValues, ...Array(forecast.length).fill(null)],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        pointRadius: 2,
        pointHoverRadius: 5,
        tension: 0.3,
      },
      {
        label: 'Forecast',
        data: [
          ...Array(historicalLength - 1).fill(null),
          historicalValues[historicalLength - 1],
          ...forecast,
        ],
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.3,
      },
      {
        label: '95% Upper Bound',
        data: [
          ...Array(historicalLength).fill(null),
          ...upper,
        ],
        borderColor: 'rgba(156, 163, 175, 0.3)',
        backgroundColor: 'rgba(156, 163, 175, 0.1)',
        borderWidth: 1,
        pointRadius: 0,
        fill: '+1',
        tension: 0.3,
      },
      {
        label: '95% Lower Bound',
        data: [
          ...Array(historicalLength).fill(null),
          ...lower,
        ],
        borderColor: 'rgba(156, 163, 175, 0.3)',
        backgroundColor: 'rgba(156, 163, 175, 0.2)',
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        tension: 0.3,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          color: 'rgb(107, 114, 128)',
          usePointStyle: true,
          padding: 15,
          filter: (item: { text: string }) => item.text !== '95% Upper Bound' && item.text !== '95% Lower Bound',
        },
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: 'rgba(17, 24, 39, 0.9)',
        titleColor: 'rgb(255, 255, 255)',
        bodyColor: 'rgb(229, 231, 235)',
        borderColor: 'rgba(59, 130, 246, 0.5)',
        borderWidth: 1,
        padding: 12,
        displayColors: true,
        callbacks: {
          label: function(context: { dataset: { label?: string }; parsed: { y: number | null } }) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              label += context.parsed.y.toFixed(2);
            }
            return label;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(156, 163, 175, 0.1)',
        },
        ticks: {
          color: 'rgb(107, 114, 128)',
        },
      },
      y: {
        grid: {
          color: 'rgba(156, 163, 175, 0.1)',
        },
        ticks: {
          color: 'rgb(107, 114, 128)',
        },
        title: {
          display: true,
          text: 'Production Units',
          color: 'rgb(107, 114, 128)',
        },
      },
    },
  };

  useEffect(() => {
    if (onChartReady && chartRef.current) {
      const exportFn = () => {
        if (chartRef.current) {
          const url = chartRef.current.canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = `forecast_chart_${new Date().toISOString().split('T')[0]}.png`;
          a.click();
        }
      };
      onChartReady(exportFn);
    }
  }, [onChartReady]);

  return (
    <div className="h-96 relative">
      <Line ref={chartRef} data={data} options={options} />
      {/* Vertical line at forecast start */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-yellow-500 opacity-50 pointer-events-none"
        style={{
          left: `${(historicalLength / allDates.length) * 100}%`,
        }}
      />
    </div>
  );
}
