import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ProposalStatus } from './create-proposal.dto';

export class UpdateProposalDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsEnum(ProposalStatus)
  @IsOptional()
  status?: ProposalStatus;
}

