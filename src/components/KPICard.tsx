interface KPICardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
}

export function KPICard({ title, value, icon }: KPICardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 transition-colors">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400 font-medium mb-1">
            {title}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>
        {icon && (
          <div className="text-blue-500 dark:text-blue-400">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
