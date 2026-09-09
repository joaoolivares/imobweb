export class DashboardResponseDto {
  user!: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  vehicles!: {
    total: number;
    available: number;
    sold: number;
  };
  campaigns!: {
    total: number;
    published: number;
  };
  marketplaces!: {
    total: number;
    published: number;
    failed: number;
    syncing: number;
  };
}
