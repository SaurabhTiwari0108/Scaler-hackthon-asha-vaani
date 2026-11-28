interface SoundwaveProps {
  active: boolean;
}

export function Soundwave({ active }: SoundwaveProps) {
  if (!active) return null;
  return (
    <div
      className="flex items-center justify-center gap-1 h-12"
      aria-hidden
    >
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          className="soundwave-bar w-1.5 rounded-full bg-teal-500"
          style={{ height: 8 }}
        />
      ))}
    </div>
  );
}
