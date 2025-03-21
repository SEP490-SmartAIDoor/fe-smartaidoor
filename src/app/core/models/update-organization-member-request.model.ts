import { OrganizationMemberRole } from './organization-member-role.enum';

export interface UpdateOrganizationMemberRequest {
  position?: string;
  department?: string;
  isActive: boolean;
  memberRole: OrganizationMemberRole;
}