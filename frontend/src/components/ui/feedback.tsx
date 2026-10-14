import { cn } from '@/lib/utils';

export function Alert({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) { return <div role="alert" className={cn('rounded-md border bg-card p-4 text-sm', className)} {...props} />; }
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) { return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-muted', className)} {...props} />; }
export function EmptyState({ title, description }: { title: string; description?: string }) { return <div className="flex min-h-40 flex-col items-center justify-center text-center"><h3 className="font-semibold">{title}</h3>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>; }
export function LoadingState() { return <div className="space-y-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-24 w-full" /></div>; }
export function ErrorState({ message = 'Não foi possível carregar os dados.' }: { message?: string }) { return <Alert className="border-red-200 text-destructive">{message}</Alert>; }
