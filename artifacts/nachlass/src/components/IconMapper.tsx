import React from 'react';
import * as Icons from 'lucide-react';
import { LucideProps } from 'lucide-react';

interface IconMapperProps extends LucideProps {
  name?: string;
}

const EMOJI_ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  '🚗': Icons.Car,
  '🏦': Icons.Landmark,
  '🏛️': Icons.Landmark,
  '💼': Icons.Briefcase,
  '🏠': Icons.Home,
  '⚡': Icons.Zap,
  '🗑️': Icons.Trash2,
  '📱': Icons.Smartphone,
  '📶': Icons.Wifi,
  '🛡️': Icons.Shield,
  '🏢': Icons.Building,
  '🕯️': Icons.HeartHandshake,
  '🕯': Icons.HeartHandshake,
  '📋': Icons.Folder,
};

export function IconMapper({ name, ...props }: IconMapperProps) {
  if (!name) return <Icons.Folder {...props} />;

  const emojiMatch = EMOJI_ICON_MAP[name.trim()];
  if (emojiMatch) {
    const EmojiIcon = emojiMatch;
    return <EmojiIcon {...props} />;
  }
  
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  let IconComponent = Icons.Folder;
  
  if (normalized.includes('car') || normalized.includes('fahrzeug') || normalized.includes('kfz')) IconComponent = Icons.Car;
  else if (normalized.includes('bank') || normalized.includes('money') || normalized.includes('konto')) IconComponent = Icons.Landmark;
  else if (normalized.includes('tax') || normalized.includes('steuer')) IconComponent = Icons.Landmark;
  else if (normalized.includes('pension') || normalized.includes('rente')) IconComponent = Icons.Briefcase;
  else if (normalized.includes('home') || normalized.includes('house') || normalized.includes('haus')) IconComponent = Icons.Home;
  else if (normalized.includes('energy') || normalized.includes('energie') || normalized.includes('power')) IconComponent = Icons.Zap;
  else if (normalized.includes('trash') || normalized.includes('abfall') || normalized.includes('muell')) IconComponent = Icons.Trash2;
  else if (normalized.includes('phone') || normalized.includes('handy') || normalized.includes('telefon')) IconComponent = Icons.Smartphone;
  else if (normalized.includes('wifi') || normalized.includes('internet')) IconComponent = Icons.Wifi;
  else if (normalized.includes('shield') || normalized.includes('versicherung')) IconComponent = Icons.Shield;
  else if (normalized.includes('gov') || normalized.includes('behoerde') || normalized.includes('amt')) IconComponent = Icons.Building;
  else if (normalized.includes('sterbefall') || normalized.includes('bestattung')) IconComponent = Icons.HeartHandshake;
  else if (normalized.includes('heart') || normalized.includes('family') || normalized.includes('familie')) IconComponent = Icons.Heart;
  else if (normalized.includes('doc') || normalized.includes('file')) IconComponent = Icons.FileText;

  return <IconComponent {...props} />;
}
