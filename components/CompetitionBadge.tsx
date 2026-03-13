'use client';

import { Badge } from '@/components/ui/badge';

interface CompetitionBadgeProps {
  level: 'Low' | 'Medium' | 'High';
}

const competitionConfig = {
  Low: {
    className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    label: 'Low',
  },
  Medium: {
    className: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    label: 'Medium',
  },
  High: {
    className: 'bg-red-500/10 text-red-400 border-red-500/30',
    label: 'High',
  },
};

export function CompetitionBadge({ level }: CompetitionBadgeProps) {
  const config = competitionConfig[level];
  
  return (
    <Badge
      variant="outline"
      className={`${config.className} font-medium text-xs`}
    >
      {config.label}
    </Badge>
  );
}
