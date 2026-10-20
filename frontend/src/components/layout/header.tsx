import { Bell, CircleUserRound } from 'lucide-react';
import { Button } from '@/components/ui';

export function Header() { return <header className="flex h-16 items-center justify-between border-b bg-card px-6"><div><p className="text-sm font-semibold">RevendaWebCar</p><p className="text-xs text-muted-foreground">Operations workspace</p></div><div className="flex items-center gap-2"><Button variant="ghost" size="icon" aria-label="Notificações"><Bell className="size-4" /></Button><Button variant="ghost" size="icon" aria-label="Perfil"><CircleUserRound className="size-4" /></Button></div></header>; }
