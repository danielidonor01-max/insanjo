
import { useEffect, useState } from "react";
import { UserRound, Pencil, X } from "lucide-react";

const avatarColors = [
  { background: "#ECE3FF", text: "#5500FF" },
  { background: "#FFE6EB", text: "#F75274" },
  { background: "#C7FFE7", text: "#00BC6D" },
  { background: "#FFE6D4", text: "#F4781F" },
  { background: "#FFE0E0", text: "#EF3D3D" },
  { background: "#EAF3FF", text: "#044395" },
];

const getInitials = (value = "") =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const getAvatarColor = (initials) => {
  if (!initials) return null;

  const hash = initials
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return avatarColors[hash % avatarColors.length];
};

const Avatar = ({
  size = 40,
  source,
  initials = "",
  editButton = false,
  onEditPress,
  className = "",
  preview = true,
}) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const displayInitials = getInitials(initials);
  const avatarColor = getAvatarColor(displayInitials);
  const hasImage = Boolean(source);

  const closePreview = () => setIsPreviewOpen(false);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closePreview();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isPreviewOpen]);

  const handleEdit = (event) => {
    event.stopPropagation();
    onEditPress?.();
  };

  return (
    <>
      <div
        className={`relative inline-flex shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <button
          type="button"
          onClick={() => {
            if (hasImage && preview) setIsPreviewOpen(true);
          }}
          disabled={!hasImage || !preview}
          aria-label={hasImage ? "Preview profile photo" : "Avatar"}
          className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full ${
            hasImage && preview ? "cursor-pointer" : "cursor-default"
          }`}
          style={{
            backgroundColor: avatarColor?.background || "var(--color-surface)",
          }}
        >
          {hasImage ? (
            <img
              src={source}
              alt="Profile"
              loading="lazy"
              className="h-full w-full rounded-full object-cover"
            />
          ) : displayInitials ? (
            <span
              className="select-none font-semibold leading-none"
              style={{
                fontSize: size * 0.36,
                color: avatarColor?.text,
              }}
            >
              {displayInitials}
            </span>
          ) : (
            <UserRound
              size={size * 0.5}
              className="text-muted"
              strokeWidth={1.6}
            />
          )}
        </button>

        {editButton && (
          <button
            type="button"
            onClick={handleEdit}
            aria-label="Edit profile photo"
            className="absolute bottom-0 right-0 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-accent shadow-sm transition-colors hover:bg-surface-hover"
          >
            <Pencil size={13} strokeWidth={2} />
          </button>
        )}
      </div>

      {isPreviewOpen && hasImage && (
        <div
          className="fixed min-h-dvh h-full w-full inset-0 z-100 flex items-center justify-center bg-black/85 p-5 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePreview();
          }}
          role="presentation"
        >
          <div
            className="relative flex max-h-[90vh] max-w-[90vw] flex-col items-center"
            role="dialog"
            aria-modal="true"
            aria-label="Profile photo preview"
          >
            <button
              type="button"
              onClick={closePreview}
              aria-label="Close preview"
              className="absolute -right-2 -top-12 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X size={21} />
            </button>

            <img
              src={source}
              alt="Profile preview"
              className="max-h-[75vh] max-w-[85vw] rounded-xl object-contain"
            />

            {editButton && (
              <button
                type="button"
                onClick={handleEdit}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
              >
                <Pencil size={15} />
                Edit photo
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Avatar;
