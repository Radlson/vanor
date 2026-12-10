import { useRef } from 'react';

type BackupBarProps = {
  disabled: boolean;
  due: boolean;
  hint: string | null;
  error: string | null;
  status: string | null;
  onExport: () => void;
  onFile: (file: File) => void;
};

export function BackupBar({ disabled, due, hint, error, status, onExport, onFile }: BackupBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <footer className="backup">
      <div className="backup-actions">
        <button type="button" className={due ? 'is-due' : undefined} onClick={onExport} disabled={disabled}>
          Exportera backup
        </button>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={disabled}>
          Återställ backup
        </button>
      </div>
      <input
        ref={inputRef}
        data-testid="restore-file"
        className="file-input"
        type="file"
        accept="application/json,.json"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
      {hint ? <p className="backup-hint">{hint}</p> : null}
      {error ? (
        <p className="message is-error" role="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="message" role="status">
          {status}
        </p>
      ) : null}
      <p className="note">
        Allt sparas bara i den här webbläsaren. Om du rensar webbläsardata kan historiken försvinna.
        Ta en backup om du vill flytta eller återställa den.
      </p>
    </footer>
  );
}
