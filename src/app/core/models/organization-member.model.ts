import { Guid } from 'guid-typescript';
import { OrganizationMemberRole } from './organization-member-role.enum';

export interface OrganizationMember {
  id: Guid;
  organizationId: Guid;
  userId: Guid;
  position?: string;
  department?: string;
  isActive: boolean;
  joinedDate: Date;
  code?: string;
  organizationName: string;
  memberRole: OrganizationMemberRole;
  userName: string;
  userEmail: string;
}