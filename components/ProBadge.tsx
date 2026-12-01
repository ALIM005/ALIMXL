interface ProBadgeProps {
  className?: string;
}

export default function ProBadge({ className = "" }: ProBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none tracking-wide text-white ${className}`}
      style={{ background: "linear-gradient(135deg, #0f766e 0%, #15803d 55%, #ca8a04 100%)" }}
      aria-label="Pro feature"
    >
      PRO
    </span>
  );
}
