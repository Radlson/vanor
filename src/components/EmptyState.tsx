import { useRef } from 'react';

type EmptyStateProps = {
  error: string | null;
  onFile: (file: File) => void;
};

export function EmptyState({ error, onFile }: EmptyStateProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <main className="app">
      <h1>vanor</h1>
      <section className="empty">
        <h2>Inga vanor är importerade ännu.</h2>
        <p>Välj en inställningsfil för att komma igång.</p>
        <button type="button" onClick={() => inputRef.current?.click()}>
          Importera vanor
        </button>
        <input
          ref={inputRef}
          data-testid="import-file"
          className="file-input"
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onFile(file);
          }}
        />
        {error ? (
          <p className="message is-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="note">
          Allt sparas bara i den här webbläsaren. Om du rensar webbläsardata kan historiken försvinna.
          Ta en backup om du vill flytta eller återställa den.
        </p>
      </section>
    </main>
  );
}
