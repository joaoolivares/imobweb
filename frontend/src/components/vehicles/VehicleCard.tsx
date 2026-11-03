import Link from 'next/link';
import { ArrowUpRight, CarFront } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

interface VehicleCardProps {
  vehicle: {
    id: string;
    brand: string;
    model: string;
    version?: string | null;
    year: number;
    mileage: number;
    price: number; // in cents
    status: string;
    color?: string;
    fuelType?: string;
    transmission?: string;
    doors?: number | null;
    mediaUrls?: string[];
    // photos?: string[]; // placeholder
  };
}

export function VehicleCard({ vehicle }: VehicleCardProps) {
  const priceFormatted = formatPrice(vehicle.price);
  const photoUrl = vehicle.mediaUrls?.[0]
    ? /^https?:\/\//.test(vehicle.mediaUrls[0])
      ? vehicle.mediaUrls[0]
      : `${process.env.NEXT_PUBLIC_API_BASE_URL}${vehicle.mediaUrls[0]}`
    : null;
  const statusLabel: Record<string, string> = {
    AVAILABLE: 'Disponível',
    PREPARING: 'Em preparação',
    RESERVED: 'Reservado',
    SOLD: 'Vendido',
    INACTIVE: 'Inativo',
  };
  const statusBadgeClasses: Record<string, string> = {
    AVAILABLE: 'bg-green-100 text-green-800',
    PREPARING: 'bg-blue-100 text-blue-800',
    RESERVED: 'bg-yellow-100 text-yellow-800',
    SOLD: 'bg-gray-100 text-gray-800',
    INACTIVE: 'bg-red-100 text-red-800',
  };
  const statusBadge = statusBadgeClasses[vehicle.status] || 'bg-gray-100 text-gray-800';

  return (
    <Link href={`/veiculos/${vehicle.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:shadow-md">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#e6e8ea]">
          {photoUrl ? (
            <div
              role="img"
              aria-label={`${vehicle.brand} ${vehicle.model}`}
              className="size-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{ backgroundImage: `url("${photoUrl}")` }}
            />
          ) : (
            <div className="grid size-full place-items-center text-[#9aa2ae]"><CarFront className="size-12" /></div>
          )}
          <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${statusBadge}`}>
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-current" />
            {statusLabel[vehicle.status] ?? vehicle.status}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">{vehicle.brand}</p>
              <h3 className="truncate text-base font-semibold text-[#191c1e] transition-colors group-hover:text-[#b70011] [font-family:'Space_Grotesk',sans-serif]">
                {vehicle.model} {vehicle.version ?? ''}
              </h3>
            </div>
            <ArrowUpRight className="mt-1 size-4 shrink-0 text-[#667085] transition group-hover:text-[#b70011]" />
          </div>

          <div className="space-y-1 text-xs text-[#59637b]">
            <p>{vehicle.year} · {vehicle.color ?? 'Cor não informada'}</p>
            <p className="truncate">{vehicle.fuelType} · {vehicle.transmission} · {vehicle.doors ?? '-'} portas</p>
          </div>
          <div className="mt-auto flex items-end justify-between gap-2 border-t border-[#e8ebef] pt-3">
            <span className="text-[11px] text-[#667085]">{vehicle.mileage.toLocaleString('pt-BR')} km</span>
            <span className="text-right text-base font-bold tabular-nums text-[#b70011]">{priceFormatted}</span>
          </div>
        </div>
    </Link>
  );
}
