import { useState } from 'react';
import { Brain, CheckCircle, XCircle, Loader, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, TrainResponse } from '../services/api';
import { FileUpload } from '../components/FileUpload';
import { DataPreview } from '../components/DataPreview';
import { KPICard } from '../components/KPICard';

interface TrainModelProps {
  onNavigate?: (page: 'dashboard' | 'train') => void;
}

export function TrainModel({ onNavigate }: TrainModelProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<string[][] | null>(null);
  const [training, setTraining] = useState(false);
  const [trainResponse, setTrainResponse] = useState<TrainResponse | null>(null);
  const [trainingStatus, setTrainingStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setTrainingStatus('idle');
    setTrainResponse(null);

    const text = await file.text();
    const rows = text.split('\n').filter(row => row.trim()).slice(0, 11).map(row => row.split(','));
    setPreviewData(rows);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setTrainingStatus('idle');
    setTrainResponse(null);
  };

  const handleTrain = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setTraining(true);
    setTrainingStatus('idle');

    try {
      const response = await api.trainModel(selectedFile);
      setTrainResponse(response);
      setTrainingStatus('success');
      toast.success(response.message || 'Model trained successfully!');
    } catch (error: any) {
      setTrainingStatus('error');
      const errorMsg = error.message || 'Failed to train model. Please check the API connection.';
      toast.error(errorMsg);
      console.error(error);
    } finally {
      setTraining(false);
    }
  };

  const formatOrder = (order: [number, number, number], seasonal: [number, number, number, number]) => {
    return `(${order.join(',')})(${seasonal.join(',')})${seasonal[3]}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Train Forecasting Model
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Upload production data to train the ARIMA forecasting model
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Upload Training Data
        </h2>
        <FileUpload
          onFileSelect={handleFileSelect}
          selectedFile={selectedFile}
          onClear={handleClearFile}
        />
      </div>

      {previewData && <DataPreview data={previewData} />}

      {selectedFile && (
        <div className="flex justify-center">
          <button
            onClick={handleTrain}
            disabled={training}
            className="px-8 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg flex items-center gap-3 text-lg font-medium transition-colors"
          >
            {training ? (
              <>
                <Loader className="w-6 h-6 animate-spin" />
                Training Model...
              </>
            ) : (
              <>
                <Brain className="w-6 h-6" />
                Train Model
              </>
            )}
          </button>
        </div>
      )}

      {trainingStatus !== 'idle' && (
        <div
          className={`p-6 rounded-lg flex items-start gap-4 ${
            trainingStatus === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-500'
              : 'bg-red-50 dark:bg-red-900/20 border-2 border-red-500'
          }`}
        >
          {trainingStatus === 'success' ? (
            <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-1" />
          ) : (
            <XCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
          )}
          <div className="flex-1">
            <h3
              className={`text-lg font-semibold mb-1 ${
                trainingStatus === 'success' ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'
              }`}
            >
              {trainingStatus === 'success' ? 'Training Successful!' : 'Training Failed'}
            </h3>
            <p
              className={
                trainingStatus === 'success' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
              }
            >
              {trainingStatus === 'success'
                ? 'Your model has been trained successfully and is ready for forecasting.'
                : 'There was an error training the model. Please check your data format and try again.'}
            </p>
          </div>
        </div>
      )}

      {trainResponse && trainingStatus === 'success' && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Model Performance Metrics
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard title="MAE" value={trainResponse.metrics.MAE.toFixed(4)} />
            <KPICard title="RMSE" value={trainResponse.metrics.RMSE.toFixed(4)} />
            <KPICard title="MAPE" value={`${trainResponse.metrics.MAPE.toFixed(2)}%`} />
            <KPICard 
              title="ARIMA Order" 
              value={formatOrder(trainResponse.order.order, trainResponse.order.seasonal_order)} 
            />
          </div>
          {onNavigate && (
            <div className="flex justify-center mt-6">
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
              >
                View Dashboard
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
