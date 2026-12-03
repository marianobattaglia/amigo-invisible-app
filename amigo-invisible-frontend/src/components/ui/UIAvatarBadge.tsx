type UIAvatarBadgeProps = {
  photoURL?: string | null;
  size?: number;
};

export function UIAvatarBadge({ photoURL, size = 96 }: UIAvatarBadgeProps) {
  const dimension = `${size}px`;
  return (
    <div className="avatar-badge" style={{ width: dimension, height: dimension }}>
      {photoURL ? (
        <img src={photoURL} className="avatar-image" alt="avatar" referrerPolicy="no-referrer" />
      ) : (
        <div className="avatar-image" style={{ display: 'grid', placeItems: 'center', fontSize: size * 0.35 }}>
          😊
        </div>
      )}
      <div className="avatar-emoji" aria-hidden>
        🎁
      </div>
    </div>
  );
}
