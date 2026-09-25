import React from 'react';

const URL_PATTERN = /(https:\/\/[^\s<>()"']+)/g;

function trimUrlPunctuation(value: string) {
  const match = value.match(/^(.*?)([.,;:!?]+)?$/);
  return { url: match?.[1] || value, suffix: match?.[2] || '' };
}

function normalizeAllowedUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

type AiRichTextProps = {
  text: string;
  allowedUrls: readonly string[];
  className?: string;
};

/** Renders model text as prose and links only URLs supplied by a vetted source list. */
export function AiRichText({ text, allowedUrls, className = '' }: AiRichTextProps) {
  const allowed = new Set(allowedUrls.map(normalizeAllowedUrl).filter((url): url is string => Boolean(url)));

  return (
    <div className={`whitespace-pre-wrap break-words ${className}`}>
      {text.split(URL_PATTERN).map((part, index) => {
        if (!part.startsWith('https://')) return <React.Fragment key={index}>{part}</React.Fragment>;
        const { url, suffix } = trimUrlPunctuation(part);
        const normalizedUrl = normalizeAllowedUrl(url);
        if (!normalizedUrl || !allowed.has(normalizedUrl)) return <React.Fragment key={index}>{part}</React.Fragment>;
        return (
          <React.Fragment key={index}>
            <a href={normalizedUrl} target="_blank" rel="noreferrer" className="font-medium text-emerald-400 underline decoration-emerald-700 underline-offset-2 hover:text-emerald-300">
              {url}
            </a>
            {suffix}
          </React.Fragment>
        );
      })}
    </div>
  );
}
