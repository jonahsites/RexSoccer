import React from 'react';

/**
 * Safely renders plain text with optional **accent** highlights and line breaks
 * using React JSX elements (no raw HTML injection).
 */
export const RichAccentText: React.FC<{
  text: string;
  accentClassName?: string;
}> = ({ text, accentClassName = 'text-ice-blue' }) => {
  const safeText = typeof text === 'string' ? text : '';
  const lines = safeText.split('\n');

  return (
    <>
      {lines.map((line, lineIdx) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <React.Fragment key={lineIdx}>
            {parts.map((part, partIdx) => {
              if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                return (
                  <span key={partIdx} className={accentClassName}>
                    {part.slice(2, -2)}
                  </span>
                );
              }
              return <React.Fragment key={partIdx}>{part}</React.Fragment>;
            })}
            {lineIdx < lines.length - 1 && <br />}
          </React.Fragment>
        );
      })}
    </>
  );
};
