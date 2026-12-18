import {
  Backpack, BookOpenText, CalendarDays, Ellipsis, GraduationCap, HeartPulse, Lightbulb, School, Settings, Sun, Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { AreaId } from '../areas';

/** Um ícone por área, todos do mesmo traço (lucide, 1.75), para as abas do topo e a barra do celular. */
const ICONES: Record<AreaId | 'configuracoes' | 'mais', LucideIcon> = {
  hoje: Sun,
  financas: Wallet,
  calendario: CalendarDays,
  faculdade: GraduationCap,
  trabalho: Backpack,
  academica: BookOpenText,
  estudos: Lightbulb,
  saude: HeartPulse,
  estagio: School,
  configuracoes: Settings,
  mais: Ellipsis,
};

export function IconeArea({ id, tamanho = 20 }: { id: keyof typeof ICONES; tamanho?: number }) {
  const Icone = ICONES[id];
  return <Icone size={tamanho} strokeWidth={1.75} aria-hidden="true" className="icone-area" />;
}
