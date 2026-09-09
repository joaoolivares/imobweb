import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AiSuggestionKind, AiSuggestionStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { AI_PROVIDER, AIProvider } from './ai-provider';
import { ApproveAiSuggestionDto } from './dto/approve-ai-suggestion.dto';
import { AiSuggestionResponseDto } from './dto/ai-suggestion.response.dto';

const APPROVABLE_FIELDS = new Set([
  'brand',
  'model',
  'version',
  'color',
  'fuelType',
  'transmission',
  'description',
]);

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(AI_PROVIDER) private provider: AIProvider,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async analyzeImages(tenantId: string, vehicleId: string): Promise<AiSuggestionResponseDto> {
    await this.findVehicle(tenantId, vehicleId);
    const media = await this.prisma.vehicleMedia.findMany({
      where: { tenantId, vehicleId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    if (!media.length) {
      throw new BadRequestException('Vehicle must have media before image analysis');
    }

    const startedAt = Date.now();
    const result = await this.provider.analyzeVehicleImages({
      imageUrls: await Promise.all(media.map(item => this.storage.getUrl(item.storageKey))),
    });
    const suggestion = await this.prisma.vehicleAiSuggestion.create({
      data: {
        tenantId,
        vehicleId,
        kind: AiSuggestionKind.IMAGE_ANALYSIS,
        status: AiSuggestionStatus.PENDING,
        result,
        provider: this.provider.name,
      },
    });
    this.logger.log(
      `AI image analysis completed provider=${this.provider.name} tenant=${tenantId} vehicle=${vehicleId} suggestion=${suggestion.id} durationMs=${Date.now() - startedAt}`
    );
    return suggestion;
  }

  async generateDescription(tenantId: string, vehicleId: string): Promise<AiSuggestionResponseDto> {
    const vehicle = await this.findVehicle(tenantId, vehicleId);
    const latestAnalysis = await this.prisma.vehicleAiSuggestion.findFirst({
      where: { tenantId, vehicleId, kind: AiSuggestionKind.IMAGE_ANALYSIS },
      orderBy: { createdAt: 'desc' },
    });
    const result = await this.provider.generateVehicleDescription({
      vehicle: {
        brand: vehicle.brand,
        model: vehicle.model,
        version: vehicle.version,
        year: vehicle.year,
        modelYear: vehicle.modelYear,
        mileage: vehicle.mileage,
        color: vehicle.color,
        fuelType: vehicle.fuelType,
        transmission: vehicle.transmission,
        engine: vehicle.engine,
        doors: vehicle.doors,
        price: vehicle.price,
      },
      analysis: latestAnalysis?.result as never,
    });
    const suggestion = await this.prisma.vehicleAiSuggestion.create({
      data: {
        tenantId,
        vehicleId,
        kind: AiSuggestionKind.DESCRIPTION,
        status: AiSuggestionStatus.PENDING,
        result,
        provider: this.provider.name,
      },
    });
    this.logger.log(
      `AI description generated provider=${this.provider.name} tenant=${tenantId} vehicle=${vehicleId} suggestion=${suggestion.id}`
    );
    return suggestion;
  }

  async listSuggestions(tenantId: string, vehicleId: string): Promise<AiSuggestionResponseDto[]> {
    await this.findVehicle(tenantId, vehicleId);
    return this.prisma.vehicleAiSuggestion.findMany({
      where: { tenantId, vehicleId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approve(
    tenantId: string,
    vehicleId: string,
    suggestionId: string,
    dto: ApproveAiSuggestionDto
  ): Promise<AiSuggestionResponseDto> {
    if (!APPROVABLE_FIELDS.has(dto.field)) {
      throw new BadRequestException('Field cannot be approved');
    }
    const vehicle = await this.findVehicle(tenantId, vehicleId);
    const suggestion = await this.findSuggestion(tenantId, vehicleId, suggestionId);
    if (suggestion.status !== AiSuggestionStatus.PENDING) {
      throw new ConflictException('Suggestion was already reviewed');
    }

    const result = suggestion.result as Record<string, { value?: unknown }>;
    const fieldResult = result[dto.field];
    if (!fieldResult || fieldResult.value === undefined) {
      throw new BadRequestException('Suggestion does not contain the requested field');
    }
    if (vehicle[dto.field as keyof typeof vehicle] !== null && !dto.overrideConfirmed) {
      throw new ConflictException('Confirmed vehicle data requires explicit override');
    }

    await this.prisma.vehicle.update({
      where: { id_tenantId: { id: vehicleId, tenantId } },
      data: { [dto.field]: fieldResult.value },
    });
    const reviewed = await this.prisma.vehicleAiSuggestion.update({
      where: { id_tenantId: { id: suggestionId, tenantId } },
      data: { status: AiSuggestionStatus.APPROVED, reviewedAt: new Date() },
    });
    this.logger.log(
      `AI suggestion approved tenant=${tenantId} vehicle=${vehicleId} suggestion=${suggestionId} field=${dto.field}`
    );
    return reviewed;
  }

  async reject(tenantId: string, vehicleId: string, suggestionId: string) {
    await this.findVehicle(tenantId, vehicleId);
    await this.findSuggestion(tenantId, vehicleId, suggestionId);
    return this.prisma.vehicleAiSuggestion.update({
      where: { id_tenantId: { id: suggestionId, tenantId } },
      data: { status: AiSuggestionStatus.REJECTED, reviewedAt: new Date() },
    });
  }

  private async findVehicle(tenantId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    return vehicle;
  }

  private async findSuggestion(tenantId: string, vehicleId: string, suggestionId: string) {
    const suggestion = await this.prisma.vehicleAiSuggestion.findFirst({
      where: { id: suggestionId, tenantId, vehicleId },
    });
    if (!suggestion) throw new NotFoundException(`AI suggestion with ID ${suggestionId} not found`);
    return suggestion;
  }
}
