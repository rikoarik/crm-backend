import { IsString, IsNotEmpty, IsOptional, IsUUID, IsEnum } from 'class-validator';

export enum ProposalStatus {
  Draft = 'draft',
  Sent = 'sent',
  Accepted = 'accepted',
  Rejected = 'rejected',
}

export class GenerateProposalDto {
  @IsUUID()
  @IsNotEmpty()
  leadId: string;

  @IsUUID()
  @IsOptional()
  templateId?: string;
}

export class CreateProposalDto {
  @IsUUID()
  @IsNotEmpty()
  leadId: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsUUID()
  @IsOptional()
  templateId?: string;

  @IsEnum(ProposalStatus)
  @IsOptional()
  status?: ProposalStatus;
}

