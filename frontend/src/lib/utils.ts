import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(cents: number): string {
  const value = cents / 100;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function parsePrice(priceStr: string): number {
  // Remove any non-digit except comma and dot
  const cleaned = priceStr.replace(/[^\d,.-]/g, '');
  // Replace comma with dot for decimal
  const normalized = cleaned.replace(',', '.');
  const value = parseFloat(normalized);
  // Convert to cents, rounding to nearest integer
  return Math.round((value ?? 0) * 100);
}