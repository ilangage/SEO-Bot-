'use client';

import { TrendingUp, BarChart3, DollarSign, Zap } from 'lucide-react';

interface MetricCardsProps {
  keywordsFound?: number;
  avgSearchVolume?: number;
  avgCPC?: number;
  difficultyScore?: number;
  isLoading?: boolean;
  locationLabel?: string;
}

export function MetricCards({
  keywordsFound = 2847,
  avgSearchVolume = 3420,
  avgCPC = 4.82,
  difficultyScore = 62,
  isLoading = false,
  locationLabel,
}: MetricCardsProps) {
  const metrics = [
    {
      label: 'Total Keywords Found',
      value: keywordsFound.toLocaleString(),
      icon: TrendingUp,
      color: 'from-indigo-500 to-purple-600',
      bgGradient: 'gradient-primary',
    },
    {
      label: 'Avg. Search Volume',
      value: avgSearchVolume.toLocaleString(),
      icon: BarChart3,
      color: 'from-pink-500 to-rose-600',
      bgGradient: 'gradient-pink',
    },
    {
      label: 'Avg. CPC',
      value: `$${avgCPC.toFixed(2)}`,
      icon: DollarSign,
      color: 'from-amber-500 to-orange-600',
      bgGradient: 'gradient-amber',
    },
    {
      label: 'Difficulty Score',
      value: difficultyScore.toString(),
      icon: Zap,
      color: 'from-purple-500 to-indigo-600',
      bgGradient: 'gradient-purple',
    },
  ];

  return (
    <div className="mb-8">
      {locationLabel && (
        <h2 className="text-lg font-semibold text-foreground mb-4">
          SEO Stats for {locationLabel}
        </h2>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <div
            key={index}
            className={`relative overflow-hidden rounded-lg border border-border p-6 ${metric.bgGradient} transition-all hover:border-accent/50 group`}
          >
            {/* Background accent */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity" />

            <div className="relative z-10">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${metric.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">{metric.label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                  {isLoading ? (
                    <span className="inline-block h-8 w-16 animate-pulse rounded bg-muted" />
                  ) : (
                    metric.value
                  )}
                </p>
              </div>
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

