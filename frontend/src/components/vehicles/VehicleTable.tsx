import { formatPrice } from '@/lib/utils';
import Link from 'next/link';

const statusClasses: Record<string, string> = {
  AVAILABLE: 'bg-green-100 text-green-800',
  PREPARING: 'bg-blue-100 text-blue-800',
  RESERVED: 'bg-yellow-100 text-yellow-800',
  SOLD: 'bg-gray-100 text-gray-800',
  INACTIVE: 'bg-red-100 text-red-800',
};

interface VehicleTableProps {
  vehicles: Array<{
    id: string;
    brand: string;
    model: string;
    version?: string | null;
    year: number;
    mileage: number;
    price: number;
    status: string;
    color?: string;
    fuelType?: string;
    transmission?: string;
  }>;
  onSelect?: (id: string) => void;
}

export function VehicleTable({ vehicles, onSelect }: VehicleTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse text-left text-sm">
        <thead className="bg-[#f1f3f5] text-[11px] font-semibold uppercase tracking-wide text-[#59637b]">
          <tr>
            <th className="px-4 py-3">Foto</th>
            <th className="px-4 py-3">Marca/Modelo</th>
            <th className="px-4 py-3">Ano</th>
            <th className="px-4 py-3">KM</th>
            <th className="px-4 py-3">Preço</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e8ebef] text-[#343a46]">
          {vehicles.map((v) => (
            <tr
              key={v.id}
              className="transition-colors hover:bg-[#f7f9fb]"
              onClick={() => onSelect?.(v.id)}
              style={{ cursor: onSelect ? 'pointer' : 'default' }}
            >
              <td className="px-4 py-3">
                <div className="grid size-12 place-items-center rounded-lg bg-[#eef1f4] text-[10px] text-[#667085]">
                  Foto
                </div>
              </td>
              <td className="px-4 py-3 font-semibold text-[#191c1e]">
                {v.brand} {v.model} {v.version ? `- ${v.version}` : ''}
              </td>
              <td className="px-4 py-3">{v.year}</td>
              <td className="px-4 py-3 tabular-nums">{v.mileage.toLocaleString('pt-BR')} km</td>
              <td className="px-4 py-3 font-bold tabular-nums text-[#b70011]">{formatPrice(v.price)}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 text-xs rounded-full ${
                  statusClasses[v.status] ?? 'bg-gray-100 text-gray-800'
                }`}>
                  {{ AVAILABLE: 'Disponível', PREPARING: 'Em preparação', RESERVED: 'Reservado', SOLD: 'Vendido', INACTIVE: 'Inativo' }[v.status] ?? v.status}
                </span>
              </td>
              <td className="space-x-2 px-4 py-3">
                <Link
                  href={`/veiculos/${v.id}/edit`}
                  className="text-sm text-primary hover:underline"
                >
                  Editar
                </Link>
                {/* Delete button would need auth check; omitted here */}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
