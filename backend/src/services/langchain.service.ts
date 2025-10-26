import { ChatAnthropic } from '@langchain/anthropic';
import { ChatOpenAI } from '@langchain/openai';
import {
  ChatPromptTemplate,
  SystemMessagePromptTemplate,
  HumanMessagePromptTemplate,
  AIMessagePromptTemplate
} from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import pineconeService from './pinecone.service';
import logger from '../utils/logger';
import { Email, EmailAnalysis, DraftResponse } from '../types';

interface EmailContext {
  currentEmail: Email;
  relatedEmails: Email[];
  userPreferences?: {
    style: 'formal' | 'casual' | 'adaptive';
    signOff: string;
    maxLength: number;
  };
}

export class LangChainService {
  private opusModel: ChatAnthropic; // For reasoning and analysis
  private sonnetModel: ChatAnthropic; // For draft writing
  private embeddingModel: ChatOpenAI;

  constructor() {
    // Initialize Opus for reasoning
    this.opusModel = new ChatAnthropic({
      model: 'claude-3-opus-20240229',
      apiKey: process.env['ANTHROPIC_API_KEY']!,
      temperature: 0.2,
      maxTokens: 1000,
    });

    // Initialize Sonnet for writing
    this.sonnetModel = new ChatAnthropic({
      model: 'claude-3-5-sonnet-20241022',
      apiKey: process.env['ANTHROPIC_API_KEY']!,
      temperature: 0.7,
      maxTokens: 2000,
    });

    // OpenAI for embeddings
    this.embeddingModel = new ChatOpenAI({
      modelName: 'gpt-4o-mini',
      openAIApiKey: process.env['OPENAI_API_KEY']!,
    });
  }

  /**
   * Analyze email to understand intent and context
   */
  async analyzeEmail(email: Email, relatedEmails: Email[] = []): Promise<EmailAnalysis> {
    const startTime = Date.now();

    try {
      const analysisPrompt = ChatPromptTemplate.fromMessages([
        SystemMessagePromptTemplate.fromTemplate(
          `You are an expert email analyst. Analyze the email to understand:
          1. The sender's intent and what they're asking for
          2. The emotional tone and urgency level
          3. Key points that need to be addressed
          4. The appropriate response strategy

          Related emails are provided for context.`
        ),
        HumanMessagePromptTemplate.fromTemplate(
          `Email to analyze:
          From: {from}
          Subject: {subject}
          Body: {body}

          Related email context:
          {relatedEmails}

          Provide a structured analysis.`
        ),
      ]);

      const chain = RunnableSequence.from([
        analysisPrompt,
        this.opusModel,
        new StringOutputParser(),
      ]);

      const result = await chain.invoke({
        from: email.fromEmail,
        subject: email.subject,
        body: email.bodyPlain || email.bodyHtml || '',
        relatedEmails: relatedEmails.map(e =>
          `From: ${e.fromEmail}, Subject: ${e.subject}, Date: ${e.receivedAt}`
        ).join('\n'),
      });

      // Parse the analysis result
      const analysis: EmailAnalysis = {
        intent: this.extractSection(result, 'intent') || 'unknown',
        tone: this.extractSection(result, 'tone') || 'neutral',
        keyPoints: this.extractKeyPoints(result),
        strategy: this.extractSection(result, 'strategy') || 'standard reply',
        contextRelevance: relatedEmails.length > 0 ? 0.8 : 0.5,
        processingTime: Date.now() - startTime,
      };

      logger.info('Email analysis completed', {
        emailId: email.gmailId,
        intent: analysis.intent,
        processingTime: analysis.processingTime,
      });

      return analysis;
    } catch (error) {
      logger.error('Error analyzing email:', error);
      throw error;
    }
  }

  /**
   * Generate email draft based on analysis
   */
  async generateDraft(
    email: Email,
    analysis: EmailAnalysis,
    userPreferences?: any
  ): Promise<DraftResponse> {
    try {
      const draftPrompt = ChatPromptTemplate.fromMessages([
        SystemMessagePromptTemplate.fromTemplate(
          `You are a professional email assistant. Write a draft reply that:
          - Addresses all key points identified in the analysis
          - Matches the appropriate tone (current situation: {tone})
          - Follows the suggested strategy: {strategy}
          - Is clear, concise, and professional
          - Uses the user's preferred style: {style}
          - Ends with: {signOff}

          Write ONLY the email body. No subject line or metadata.`
        ),
        HumanMessagePromptTemplate.fromTemplate(
          `Original email:
          From: {from}
          Subject: {subject}
          Body: {body}

          Key points to address:
          {keyPoints}

          Intent: {intent}

          Write a reply:`
        ),
      ]);

      const chain = RunnableSequence.from([
        draftPrompt,
        this.sonnetModel,
        new StringOutputParser(),
      ]);

      const draftContent = await chain.invoke({
        from: email.fromEmail,
        subject: email.subject,
        body: email.bodyPlain || email.bodyHtml || '',
        keyPoints: analysis.keyPoints.join('\n- '),
        intent: analysis.intent,
        tone: analysis.tone,
        strategy: analysis.strategy,
        style: userPreferences?.style || 'adaptive',
        signOff: userPreferences?.signOff || 'Best regards',
      });

      // Clean up the draft
      const cleanedDraft = this.cleanDraftContent(draftContent);

      // Calculate confidence score
      const confidence = this.calculateConfidence(analysis, cleanedDraft);

      const response: DraftResponse = {
        content: cleanedDraft,
        confidence,
        metadata: {
          model: 'claude-3-5-sonnet',
          intent: analysis.intent,
          tone: analysis.tone,
          processingTime: Date.now() - analysis.processingTime,
        },
      };

      logger.info('Draft generated successfully', {
        emailId: email.gmailId,
        confidence,
        length: cleanedDraft.length,
      });

      return response;
    } catch (error) {
      logger.error('Error generating draft:', error);
      throw error;
    }
  }

  /**
   * Generate multiple draft variations
   */
  async generateDraftVariations(
    email: Email,
    count: number = 3
  ): Promise<DraftResponse[]> {
    try {
      // Get email context
      const relatedEmails = await this.getEmailContext(email.userId, email);

      // Analyze the email
      const analysis = await this.analyzeEmail(email, relatedEmails);

      // Generate variations with different tones/styles
      const variations: DraftResponse[] = [];
      const styles = ['formal', 'casual', 'adaptive'];

      for (let i = 0; i < Math.min(count, styles.length); i++) {
        const style = styles[i];
        if (!style) continue;

        const draft = await this.generateDraft(email, analysis, {
          style,
          signOff: this.getSignOffForStyle(style),
          maxLength: 500,
        });

        variations.push(draft);
      }

      return variations;
    } catch (error) {
      logger.error('Error generating draft variations:', error);
      throw error;
    }
  }

  /**
   * Get email context from Pinecone
   */
  private async getEmailContext(userId: string, email: Email): Promise<Email[]> {
    try {
      const similar = await pineconeService.findRelatedEmails(userId, email, 5);

      // TODO: Fetch actual email objects from database using the IDs
      // For now, return empty array
      return [];
    } catch (error) {
      logger.error('Error getting email context:', error);
      return [];
    }
  }

  /**
   * Extract section from analysis result
   */
  private extractSection(text: string, section: string): string {
    const regex = new RegExp(`${section}:?\\s*([^\\n]+)`, 'i');
    const match = text.match(regex);
    return match && match[1] ? match[1].trim() : '';
  }

  /**
   * Extract key points from analysis
   */
  private extractKeyPoints(text: string): string[] {
    const keyPointsMatch = text.match(/key points?:?\s*([\s\S]*?)(?:\n\n|$)/i);
    if (!keyPointsMatch || !keyPointsMatch[1]) return [];

    const pointsText = keyPointsMatch[1];
    return pointsText
      .split(/\n|;/)
      .map(point => point.replace(/^[-*•]\s*/, '').trim())
      .filter(point => point.length > 0);
  }

  /**
   * Clean draft content
   */
  private cleanDraftContent(draft: string): string {
    return draft
      .replace(/^(Subject|From|To|Dear).*\n/gmi, '') // Remove headers
      .replace(/^---+.*$/gm, '') // Remove separators
      .trim();
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(analysis: EmailAnalysis, draft: string): number {
    let confidence = 0.7; // Base confidence

    // Adjust based on analysis quality
    if (analysis.intent !== 'unknown') confidence += 0.1;
    if (analysis.keyPoints.length > 0) confidence += 0.1;
    if (draft.length > 50 && draft.length < 1000) confidence += 0.1;

    return Math.min(confidence, 0.95);
  }

  /**
   * Get appropriate sign-off based on style
   */
  private getSignOffForStyle(style: string): string {
    switch (style) {
      case 'formal':
        return 'Sincerely';
      case 'casual':
        return 'Thanks';
      default:
        return 'Best regards';
    }
  }
}

export default new LangChainService();