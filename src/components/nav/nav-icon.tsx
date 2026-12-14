import { BookOpen, House, Plus, Settings, Wallet, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  '/': House,
  '/kuliah': BookOpen,
  '/uang': Wallet,
  '/catat': Plus,
  '/pengaturan': Settings,
};

export function NavIcon({
  href,
  className,
  strokeWidth,
}: {
  href: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[href] ?? Plus;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
