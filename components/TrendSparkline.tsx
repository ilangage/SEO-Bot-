'use client';

import { LineChart, Line, ResponsiveContainer } from 'recharts';

interface TrendSparklineProps {
  data: number[];
  color?: string;
  height?: number;
}

export function TrendSparkline({
  data,
  color = '#6366f1',
  height = 30,
}: TrendSparklineProps) {
  // Transform array data to chart data format
  const chartData = data.map((value, index) => ({
    x: index,
    y: value,
  }));

  return (
    <div className="w-16 h-6 flex items-center">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={chartData}>
          <Line
            type="monotone"
            dataKey="y"
            stroke={color}
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
