import {
  Home,
  BookOpen,
  ClipboardList,
  CalendarDays,
  Box,
  Bell,
  GraduationCap,
  MessagesSquare,
  User,
  Settings,
  Users,
  FilePenLine,
  CheckSquare,
  Upload,
  ScrollText,
  Library,
} from 'lucide-react';
export const primary = [
  { path: '/', label: 'Početna', icon: Home },
  { path: '/materials', label: 'Materijali', icon: BookOpen },
  { path: '/assignments', label: 'Zadaci', icon: ClipboardList },
  { path: '/calendar', label: 'Kalendar', icon: CalendarDays },
  { path: '/studio', label: '3D studio', icon: Box },
];
export const secondary = [
  { path: '/announcements', label: 'Obavijesti', icon: Bell },
  { path: '/grades', label: 'Ocjene', icon: GraduationCap },
  { path: '/consultations', label: 'Konzultacije', icon: MessagesSquare },
  { path: '/attendance', label: 'Prisutnost', icon: CheckSquare },
  { path: '/profile', label: 'Moj profil', icon: User },
  { path: '/settings', label: 'Postavke', icon: Settings },
];
export const staffLinks = [
  { path: '/manage', label: 'Nastavni sadržaj', icon: FilePenLine },
  { path: '/review', label: 'Pregled predaja', icon: ClipboardList },
  { path: '/attendance-manage', label: 'Evidencija nastave', icon: CheckSquare },
];
export const adminLinks = [
  { path: '/admin/users', label: 'Korisnici i odobrenja', icon: Users },
  { path: '/admin/courses', label: 'Podaci predmeta', icon: Library },
  { path: '/admin/import', label: 'Uvoz studenata', icon: Upload },
  { path: '/admin/audit', label: 'Dnevnik aktivnosti', icon: ScrollText },
];
