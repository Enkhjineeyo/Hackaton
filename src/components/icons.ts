import { Briefcase, Calendar, CalendarOff, ClipboardList, FileText, GraduationCap, Heart, Lightbulb, Megaphone, MessageSquare, Star, Trophy, Users, type LucideIcon } from 'lucide-react';

/** Icons an admin can pick for a form (kept small to avoid bundling the full icon set). */
export const FORM_ICONS: Record<string, LucideIcon> = {
  ClipboardList, CalendarOff, Users, Briefcase, Trophy, MessageSquare, GraduationCap, Calendar, FileText, Megaphone, Heart, Star, Lightbulb,
};
