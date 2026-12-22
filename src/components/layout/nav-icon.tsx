import { Bell, Bookmark, Briefcase, Calendar, ChartNoAxesCombined, Compass, Home, Layers, MessageCircle, Network, Play, Settings, User, Users, Video } from "lucide-react";

const icons = {
  home: Home,
  compass: Compass,
  users: Users,
  layers: Layers,
  message: MessageCircle,
  bell: Bell,
  bookmark: Bookmark,
  calendar: Calendar,
  video: Video,
  network: Network,
  play: Play,
  briefcase: Briefcase,
  chart: ChartNoAxesCombined,
  user: User,
  settings: Settings,
} as const;

export type NavIconName = keyof typeof icons;

export function NavIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name as NavIconName] ?? Home;
  return <Icon className={className ?? "size-5"} aria-hidden />;
}
