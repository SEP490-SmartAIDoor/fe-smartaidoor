import { Guid } from 'guid-typescript';
import { OrganizationMemberRole } from './organization-member-role.enum';

export interface CreateOrganizationMemberRequest {
    organizationId: Guid;
    email: string;
    position?: string;
    department?: string;
    isActive: boolean;
    memberRole: OrganizationMemberRole;
  }