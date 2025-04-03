export interface SupportRequestDto {
  id: number | null;
  createdDate: string | null;
  contactName: string | null;
  email: string | null;
  phoneNumber: string | null;
  organization: string | null;
  company: string | null;
  issueType: string | null;
  issueDescription: string | null;
  impactLevel: string | null;
  systemUsed: string | null;
  hasOccurredBefore: string | null;
  attachmentFileId: string | null;
  additionalFeedback: string | null;

  // Thêm field mới:
  attachmentBase64?: string;
}
