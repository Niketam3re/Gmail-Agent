export interface Email {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  body: string;
  snippet: string;
  date: Date;
  labels: string[];
  isRead: boolean;
  attachments?: Attachment[];
}

export interface Attachment {
  filename: string;
  mimeType: string;
  size: number;
  attachmentId: string;
}

export interface EmailDraft {
  id?: string;
  emailId: string;
  userId: string;
  content: string;
  version: number;
  created_at: Date;
  isActive: boolean;
  metadata?: {
    tone?: string;
    length?: string;
    template?: string;
  };
}

export interface EmailThread {
  threadId: string;
  messages: Email[];
  participants: string[];
  subject: string;
  lastMessageDate: Date;
}