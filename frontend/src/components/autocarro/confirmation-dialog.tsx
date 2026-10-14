'use client';
import { Button } from '@/components/ui';

export function ConfirmationDialog({ title, description, onConfirm }: { title: string; description: string; onConfirm: () => void }) { return <div role="dialog" aria-modal="true" className="rounded-lg border bg-card p-6 shadow-lg"><h2 className="text-lg font-semibold">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{description}</p><div className="mt-5 flex justify-end"><Button variant="danger" onClick={onConfirm}>Confirmar</Button></div></div>; }
