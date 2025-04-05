import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private readonly apiKey = environment.gemini_apiKey;
  private genAI: GoogleGenerativeAI;
  private modelId = 'gemini-1.5-flash-latest';
  private systemPromptContent: string | null = null;
  private isLoadingPrompt = false;
  private promptLoadingPromise: Promise<string> | null = null;
  private readonly promptFilePath = 'assets/prompts/gemini-system-prompt.txt';

  constructor(
    private http: HttpClient
  ) {
    if (!this.apiKey) {
      console.error('Gemini API Key is missing in environment configuration!');
    }
    this.genAI = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null!;
  }
  private async loadAndCachePrompt(): Promise<string> {
    if (this.systemPromptContent) {
      return this.systemPromptContent;
    }
    if (this.isLoadingPrompt && this.promptLoadingPromise) {
      return this.promptLoadingPromise;
    }

    this.isLoadingPrompt = true;

    this.promptLoadingPromise = firstValueFrom(
        this.http.get(this.promptFilePath, { responseType: 'text' })
    )
    .then(promptText => {
        if (!promptText) {
            throw new Error(`Failed to load prompt content from ${this.promptFilePath} or file is empty.`);
        }
        console.log('System prompt loaded successfully.');
        this.systemPromptContent = promptText; // Cache nội dung
        return this.systemPromptContent;
    })
    .catch(error => {
        console.error(`Error loading system prompt from ${this.promptFilePath}:`, error);
        throw new Error(`Could not load system prompt: ${error.message || 'Unknown error'}`);
    })
    .finally(() => {
        this.isLoadingPrompt = false;
    });

    return this.promptLoadingPromise;
}


  async sendMessage(userMessage: string): Promise<string> {
    if (!this.apiKey || !this.genAI) {
      throw new Error('Gemini Service is not properly configured (Missing API Key or initialization failed).');
    }

    try {
      const systemPrompt = await this.loadAndCachePrompt();

      const model = this.genAI.getGenerativeModel({
        model: this.modelId,
        systemInstruction: {
          role: 'system',
          parts: [{ text: systemPrompt }]
        },
        // -----------------------------
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ]
      });

      const generationConfig = {
        temperature: 0.7,
        maxOutputTokens: 500,
      };

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: userMessage }] }],
        generationConfig: generationConfig,
      });

      const response = result.response;
      if (response.promptFeedback?.blockReason) {
        console.warn(`Gemini request blocked due to safety settings: ${response.promptFeedback.blockReason}`);
        return `Yêu cầu của bạn không thể được xử lý vì lý do an toàn (${response.promptFeedback.blockReason}). Vui lòng thử lại với nội dung khác.`;
      }

      const text = response.text();
      return text.trim();

    } catch (error: any) {
      console.error('Error calling Google Gemini API or loading prompt:', error);
       if (typeof error.message === 'string' && error.message.includes('API key not valid')) {
        throw new Error('Gemini API Key không hợp lệ. Vui lòng kiểm tra lại.');
       }
       if (typeof error.message === 'string' && error.message.includes('Could not load system prompt')) {
           throw new Error('Không thể tải cấu hình hướng dẫn cho trợ lý ảo. Vui lòng thử lại sau.');
       }

       const message = error.error?.message || error.message || 'Unknown error';
       throw new Error(`Lỗi khi gọi Gemini API: ${message}`);
    }
  }
}