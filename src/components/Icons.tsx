import type { IconId } from '../model/habits';

type IconProps = {
  id: IconId;
};

export function HabitIcon({ id }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon-svg">
      {id === 'weights' ? <WeightsGlyph /> : null}
      {id === 'sit' ? <SitGlyph /> : null}
      {id === 'tooth' ? <ToothGlyph /> : null}
      {id === 'foot' ? <FootGlyph /> : null}
      {id === 'glass' ? <GlassGlyph /> : null}
      {id === 'drop' ? <DropGlyph /> : null}
      {id === 'book' ? <BookGlyph /> : null}
    </svg>
  );
}

function WeightsGlyph() {
  return (
    <>
      <path
        fill="currentColor"
        d="M3.2 9.2h2.1v5.6H3.2A1.2 1.2 0 0 1 2 13.6v-3.2a1.2 1.2 0 0 1 1.2-1.2Zm15.5 0h2.1A1.2 1.2 0 0 1 22 10.4v3.2a1.2 1.2 0 0 1-1.2 1.2h-2.1V9.2Z"
      />
      <path fill="currentColor" d="M5.3 7.6h2.3v8.8H5.3V7.6Zm11.1 0h2.3v8.8h-2.3V7.6Z" />
      <path fill="currentColor" d="M7.6 11h8.8v2H7.6v-2Z" />
    </>
  );
}

function SitGlyph() {
  return (
    <>
      <circle cx="12" cy="5" r="2" fill="currentColor" />
      <path
        fill="currentColor"
        d="M12 8.2c-.9 1.6-2.4 2.5-4.6 2.9 1.5 1.5 2.9 2.2 4.6 2.2s3.1-.7 4.6-2.2c-2.2-.4-3.7-1.3-4.6-2.9Z"
      />
      <path
        fill="currentColor"
        d="M4.6 16.4c2.2-1.6 4.6-2.3 7.4-2.3s5.2.7 7.4 2.3c-2.2 1.2-4.7 1.8-7.4 1.8s-5.2-.6-7.4-1.8Z"
      />
    </>
  );
}

function ToothGlyph() {
  return (
    <path
      fill="currentColor"
      d="M8.1 4.8c1.1-1.5 2.2-1.9 3.9-1.9s2.8.4 3.9 1.9c1.1 1.6 2.1 4.1 1.5 6.4-.4 1.6-1.1 3.1-1.5 5-.2 1.2-.8 1.7-1.5 1.2-.8-.6-1-2.1-1.3-3.5-.3-1-.6-1.3-1.1-1.3s-.8.3-1.1 1.3c-.3 1.4-.5 2.9-1.3 3.5-.7.5-1.3 0-1.5-1.2-.4-1.9-1.1-3.4-1.5-5C6 8.9 7 6.4 8.1 4.8Z"
    />
  );
}

function FootGlyph() {
  return (
    <>
      <ellipse cx="12.2" cy="15.2" rx="4" ry="5" fill="currentColor" />
      <circle cx="7.4" cy="8.4" r="1.45" fill="currentColor" />
      <circle cx="10.5" cy="6.3" r="1.45" fill="currentColor" />
      <circle cx="13.8" cy="6.5" r="1.45" fill="currentColor" />
      <circle cx="16.6" cy="8.7" r="1.35" fill="currentColor" />
    </>
  );
}

function GlassGlyph() {
  return (
    <path
      fill="currentColor"
      d="M7.6 3.2h8.8l-1 11.2a2.4 2.4 0 0 1-2.4 2.2h-2a2.4 2.4 0 0 1-2.4-2.2L7.6 3.2Zm1.5 3.2h5.8l.2-1.6H8.9l.2 1.6Z"
    />
  );
}

function DropGlyph() {
  return (
    <path
      fill="currentColor"
      d="M12 3.2c.4 2.2 4.8 6.4 4.8 10a4.8 4.8 0 0 1-9.6 0c0-3.6 4.4-7.8 4.8-10Z"
    />
  );
}

function BookGlyph() {
  return (
    <path
      fill="currentColor"
      d="M5 5.2A2.2 2.2 0 0 1 7.2 3H19v15.2H7.4A2.4 2.4 0 0 0 5 20.6V5.2Zm2.4.2v10.2H17V5.4H7.4Z"
    />
  );
}
