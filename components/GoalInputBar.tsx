'use client';

import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  generateSeedKeywords,
  syncGeneratedSeedsToInput,
} from '@/lib/seo/generateSeedKeywords';
import type { SeedContext } from '@/types/seo';

const LOADING_MESSAGES = [
  'Analyzing your goal...',
  'Detecting search intent...',
  'Generating relevant seed keywords...',
];

type GenerateStatus = 'idle' | 'loading' | 'success' | 'error';

interface GoalInputBarProps {
  onKeywordsGenerated: (keywords: string[]) => void;
  existingSeeds?: string[];
  syncMode?: 'replace' | 'merge';
  context?: SeedContext;
  disabled?: boolean;
}

export function GoalInputBar({
  onKeywordsGenerated,
  existingSeeds = [],
  syncMode = 'replace',
  context,
  disabled,
}: GoalInputBarProps) {
  const [goalText, setGoalText] = useState('');
  const [status, setStatus] = useState<GenerateStatus>('idle');
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0]);
  const [errorMessage, setErrorMessage] = useState('');
  const [detectedIntents, setDetectedIntents] = useState<string[]>([]);
  const [intentSummary, setIntentSummary] = useState<string | null>(null);

  const handleGenerate = async () => {
    const trimmed = goalText.trim();
    if (!trimmed || status === 'loading') return;

    setStatus('loading');
    setErrorMessage('');

    let msgIndex = 0;
    const interval = setInterval(() => {
      msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
      setLoadingMessage(LOADING_MESSAGES[msgIndex]);
    }, 600);

    try {
      const ctx: SeedContext = {
        ...context,
        maxSeeds: context?.maxSeeds ?? 20,
        syncMode,
      };

      let result: {
        success?: boolean;
        keywords?: string[];
        error?: string;
        detectedIntent?: string[];
        intentSummary?: string;
      };
      try {
        const res = await fetch('/api/generate-seed-keywords', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal: trimmed, context: ctx }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          result = { success: false, keywords: [], error: json.error ?? 'Failed' };
        } else {
          result = json;
          if (!Array.isArray(result?.keywords) || result.keywords.length === 0) {
            const fallback = await generateSeedKeywords(trimmed, ctx);
            if (fallback.keywords?.length) result = fallback;
          }
        }
      } catch {
        result = await generateSeedKeywords(trimmed, ctx);
      }

      clearInterval(interval);

      const keywords = Array.isArray(result?.keywords) ? result.keywords : [];
      if (result?.success && keywords.length > 0) {
        const synced = syncGeneratedSeedsToInput(keywords, existingSeeds, syncMode);
        onKeywordsGenerated(synced);
        const intents = Array.isArray(result.detectedIntent)
          ? result.detectedIntent
              .map((i) => i.trim())
              .filter(Boolean)
          : [];
        setDetectedIntents(intents);
        setIntentSummary(
          typeof result.intentSummary === 'string'
            ? result.intentSummary.trim()
            : null,
        );
        setStatus('success');
        setTimeout(() => setStatus('idle'), 2000);
      } else {
        setStatus('error');
        setErrorMessage(
          result?.error ??
            'Could not generate seed keywords. Please refine your goal and try again.'
        );
      }
    } catch {
      clearInterval(interval);
      setStatus('error');
      setErrorMessage(
        'Could not generate seed keywords. Please refine your goal and try again.'
      );
    } finally {
      clearInterval(interval);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card/80 p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground mb-0.5">
          Describe Your Goal
        </h3>
        <p className="text-xs text-muted-foreground">
          Describe your business goal, target audience, service, or SEO
          objective. AI will suggest the best seed keywords for research.
        </p>
        {intentSummary && (
          <p className="mt-1 text-[11px] text-muted-foreground/90">
            {intentSummary}
          </p>
        )}
        {detectedIntents.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-muted-foreground/80">
              Detected search intent:
            </span>
            {detectedIntents.map((intent) => (
              <span
                key={intent}
                className="inline-flex items-center rounded-full border border-border/70 bg-secondary/60 px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground"
              >
                {intent}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <textarea
          value={goalText}
          onChange={(e) => setGoalText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleGenerate();
            }
          }}
          placeholder="e.g. I want buyer intent keywords for CRM software targeting small businesses"
          rows={2}
          disabled={disabled || status === 'loading'}
          className="flex-1 min-h-[60px] px-4 py-2.5 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground/70 border border-border focus:border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm resize-none transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        />
        <Button
          type="button"
          onClick={handleGenerate}
          disabled={!goalText.trim() || disabled || status === 'loading'}
          className="shrink-0 gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white border-0 h-[60px] px-5 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="hidden sm:inline">Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              AI Generate Seeds
            </>
          )}
        </Button>
      </div>

      {status === 'loading' && (
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-3 h-3 animate-spin" />
          {loadingMessage}
        </p>
      )}

      {status === 'success' && (
        <p className="text-xs text-emerald-400 flex items-center gap-2">
          <Sparkles className="w-3 h-3" />
          Seed keywords generated successfully
        </p>
      )}

      {status === 'error' && (
        <p className="text-xs text-amber-400 flex items-center gap-2">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
