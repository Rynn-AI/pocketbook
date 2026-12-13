import { BookOpen, Plus, Settings, Wallet, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  '/kuliah': BookOpen,
  '/uang': Wallet,
  '/catat': Plus,
  '/pengaturan': Settings,
};

export function NavIcon({ href, className }: { href: string; className?: string }) {
  const Icon = ICONS[href] ?? Plus;
  return <Icon className={className} aria-hidden="true" />;
}
