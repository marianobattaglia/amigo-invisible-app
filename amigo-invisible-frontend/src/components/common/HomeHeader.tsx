import { UIAvatarBadge } from '../ui/UIAvatarBadge';

type HomeHeaderProps = {
  photoURL?: string;
  title?: string;
  subtitle?: string;
  size?: number;
};

export function HomeHeader({ photoURL, title = 'Amigo Invisible', subtitle = 'Juga con tus amigos de forma divertida', size = 96 }: HomeHeaderProps) {
  return (
    <div className="home-header">
      <UIAvatarBadge photoURL={photoURL} size={size} />
      <h1 className="home-title">{title}</h1>
      <p className="home-subtitle">{subtitle}</p>
    </div>
  );
}


