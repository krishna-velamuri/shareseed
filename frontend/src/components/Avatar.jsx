import { fileUrl } from "../lib/api";

/**
 * Avatar with optional uploaded photo. Falls back to initial + colored background.
 * size: number in px
 */
export default function Avatar({ user, size = 40, className = "", testId }) {
  const name = user?.name || "S";
  const initial = name.charAt(0).toUpperCase();
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  const hasPhoto = !!user?.avatar_url;

  return (
    <div
      data-testid={testId}
      className={`rounded-full overflow-hidden flex items-center justify-center font-heading font-semibold shrink-0 ${
        hasPhoto ? "" : "bg-[#3A5A40] text-[#F9F6F0]"
      } ${className}`}
      style={style}
      aria-label={name}
    >
      {hasPhoto ? (
        <img
          src={fileUrl(user.avatar_url)}
          alt={name}
          className="w-full h-full object-cover"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
