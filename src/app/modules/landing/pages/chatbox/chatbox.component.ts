import { Component } from '@angular/core';
import { GeminiService } from 'src/app/core/services/gemini.service';

interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  type?: 'text' | 'topics';
  topics?: string[];
}

@Component({
  selector: 'app-chatbox',
  templateUrl: './chatbox.component.html',
  styleUrls: ['./chatbox.component.scss']
})
export class ChatboxComponent {
  isChatOpen = false;
  userInput = '';
  messages: ChatMessage[] = [];

  constructor(private geminiService: GeminiService) {}

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
  }

  onUserSend(): void {
    const content = this.userInput.trim();
    if (!content) { return; }

    // Đẩy tin nhắn của user
    this.messages.push({
      sender: 'user',
      text: content,
      timestamp: this.getCurrentTime()
    });
    this.userInput = '';
    this.callGemini(content);
  }

  private async callGemini(userMessage: string): Promise<void> {
    const loadingMsgIndex = this.messages.push({
      sender: 'bot',
      text: 'Đang xử lý...',
      timestamp: this.getCurrentTime()
    }) - 1;

    try {
      const geminiResponse = await this.geminiService.sendMessage(userMessage);
      this.messages[loadingMsgIndex].text = geminiResponse;
    } catch (err) {
      this.messages[loadingMsgIndex].text = 'Xin lỗi, có lỗi xảy ra khi gọi Gemini API.';
      console.error(err);
    }
  }

  private getCurrentTime(): string {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
