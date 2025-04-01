import { Component } from '@angular/core';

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

  constructor() {
    this.pushBotMessage('Xin chào, tôi là ADSFO Assistant! Tôi có thể giúp gì cho bạn?', 'text');
    this.pushBotMessage('Chọn một chủ đề hoặc hỏi trực tiếp:', 'topics', [
      'Giới thiệu chung',
      'Mục tiêu và phạm vi',
      'Tính năng chính',
      'Hạn chế và ngoại lệ',
      'Thiết bị & triển khai',
      'Bảo mật & quản trị',
      'Vận hành & sử dụng',
      'Gói dịch vụ & gia hạn',
      'Trường hợp khẩn cấp',
      'Các câu hỏi khác'
    ]);
  }

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
  }

  onUserSend(): void {
    const content = this.userInput.trim();
    if (!content) { return; }

    this.messages.push({
      sender: 'user',
      text: content,
      timestamp: this.getCurrentTime(),
      type: 'text'
    });

    this.handleUserMessage(content);
    this.userInput = '';
    this.scrollToBottom(); // Cuộn xuống dưới sau khi gửi tin nhắn
  }

  onSelectTopic(topic: string): void {
    this.messages.push({
      sender: 'user',
      text: topic,
      timestamp: this.getCurrentTime(),
      type: 'text'
    });
    this.handleUserMessage(topic);
    this.scrollToBottom(); // Cuộn xuống dưới sau khi chọn topic
  }

  handleUserMessage(content: string): void {
    const lower = content.toLowerCase();

    // Logic xử lý câu hỏi
    if (lower.includes('hệ thống ai-integrated door system for offices') || lower.includes('adsfo là gì')) {
      this.pushBotMessage('ADSFO là một giải pháp kiểm soát ra vào văn phòng được tích hợp trí tuệ nhân tạo (AI) và thiết bị IoT, giúp nhận diện khuôn mặt để mở cửa, ghi nhận lịch sử ra vào, đồng thời cung cấp giao diện quản lý trên web và di động.', 'text');
    } else if (lower.includes('mục tiêu chính của adsfo')) {
      this.pushBotMessage('Cung cấp phương thức kiểm soát ra vào văn phòng hiện đại, an toàn dựa trên nhận diện khuôn mặt.\nTích hợp với các hệ thống quản lý nội bộ, tự động ghi nhận thời điểm ra vào.\nGiảm thiểu thao tác thủ công và nâng cao tính bảo mật cho doanh nghiệp.', 'text');
    } else if (lower.includes('phạm vi của dự án adsfo')) {
      this.pushBotMessage('Phạm vi của dự án bao gồm:\n- Phát triển phần mềm quản lý truy cập (web app, mobile app).\n- Tích hợp IoT để mở/đóng cửa tự động dựa trên nhận diện khuôn mặt.\n- Lưu trữ và quản lý bản ghi ra/vào trong vòng 365 ngày.\n- Cung cấp tính năng quản lý thiết bị, gia hạn dịch vụ và cảnh báo khi sắp hết hạn.\nKhông bao gồm chức năng chấm công, chỉ tập trung quản lý ra vào.', 'text');
    } else if (lower.includes('tính năng nổi bật')) {
      this.pushBotMessage('Nhận diện khuôn mặt (Face Recognition) để mở cửa.\nGhi nhận lịch sử ra vào với thời gian chi tiết.\nỨng dụng di động cho người dùng để đăng ký khuôn mặt, theo dõi thông báo.\nQuản lý thiết bị (theo dõi trạng thái, cấu hình cơ bản).\nTự động gửi cảnh báo khi sắp hết hạn subscription.\nQuản trị doanh nghiệp (thêm/xóa người dùng, quản lý gói dịch vụ, giám sát các cửa).', 'text');
    } else if (lower.includes('nhận diện vân tay') || lower.includes('nhận diện giọng nói')) {
      this.pushBotMessage('Hiện tại, hệ thống chỉ hỗ trợ nhận diện khuôn mặt. Không tích hợp nhận diện vân tay, giọng nói hoặc các loại sinh trắc học khác.', 'text');
    } else if (lower.includes('thiếu sáng') || lower.includes('vật cản')) {
      this.pushBotMessage('Không. Độ chính xác của nhận diện khuôn mặt sẽ giảm đáng kể trong điều kiện thiếu sáng hoặc khi khuôn mặt bị che khuất.', 'text');
    } else if (lower.includes('lưu trữ log') || lower.includes('lịch sử truy cập')) {
      this.pushBotMessage('Hệ thống chỉ lưu lịch sử truy cập trong vòng 365 ngày. Hiện tại không hỗ trợ lưu trữ lâu hơn hoặc xuất dữ liệu lưu trữ ở dạng khác.', 'text');
    } else if (lower.includes('mất mạng') || lower.includes('internet gián đoạn')) {
      this.pushBotMessage('Không. Hệ thống yêu cầu kết nối internet liên tục để thực hiện xác thực khuôn mặt và cập nhật dữ liệu. Khi mất mạng, bạn chỉ có thể sử dụng nút bấm thoát bên trong để ra ngoài.', 'text');
    } else if (lower.includes('thiết bị iot')) {
      this.pushBotMessage('Raspberry Pi (hoặc thiết bị cạnh tương tự) để chạy AI cục bộ và giao tiếp với server.\nCamera tiêu chuẩn để thu hình khuôn mặt.\nMàn hình cảm ứng (tùy chọn) để hiển thị kết quả nhận diện và trạng thái xác thực.\nExit button (nút thoát) để người bên trong tự mở cửa khi cần.\nMotor driver (hoặc khóa điện) để điều khiển cửa tự động.', 'text');
    } else if (lower.includes('tích hợp camera giám sát')) {
      this.pushBotMessage('Không. Phiên bản hiện tại không hỗ trợ tích hợp trực tiếp với các hệ thống giám sát khác. Hệ thống chỉ sử dụng camera chuyên dụng cho tính năng nhận diện khuôn mặt.', 'text');
    } else if (lower.includes('bảo mật dữ liệu')) {
      this.pushBotMessage('Dữ liệu khuôn mặt và lịch sử truy cập được mã hóa và lưu trên server đám mây của chúng tôi. Hệ thống cũng phân quyền sử dụng theo vai trò (Role-based Access Control) để đảm bảo chỉ người có thẩm quyền mới truy cập được dữ liệu nhạy cảm.', 'text');
    } else if (lower.includes('quản lý từ xa')) {
      this.pushBotMessage('Bạn chỉ có thể giám sát trạng thái thiết bị và thực hiện cấu hình cơ bản (như thay đổi mạng Wi-Fi, cập nhật firmware) từ giao diện quản trị. Không hỗ trợ thay đổi cài đặt nâng cao hoặc xử lý sự cố tự động.', 'text');
    } else if (lower.includes('đăng ký khuôn mặt')) {
      this.pushBotMessage('Mở ứng dụng di động hoặc web quản trị.\nChọn tính năng “Thêm người dùng mới”.\nChụp ảnh khuôn mặt rõ ràng và tải lên hệ thống.\nĐợi hệ thống xử lý, huấn luyện nhận dạng.\nHoàn tất và người dùng mới sẽ có thể mở cửa qua nhận diện khuôn mặt.', 'text');
    } else if (lower.includes('đăng ký nhiều khuôn mặt')) {
      this.pushBotMessage('Không. Mỗi lần chỉ đăng ký được một khuôn mặt. Nếu cần đăng ký thêm, bạn phải lặp lại quy trình cho từng người dùng.', 'text');
    } else if (lower.includes('gói dịch vụ')) {
      this.pushBotMessage('Chúng tôi cung cấp các gói dịch vụ theo số lượng thiết bị và thời gian sử dụng, từ gói cơ bản dành cho doanh nghiệp nhỏ cho đến gói cao cấp. Bạn có thể liên hệ bộ phận kinh doanh để biết chi tiết.', 'text');
    } else if (lower.includes('hết hạn subscription')) {
      this.pushBotMessage('Khi gói dịch vụ hết hạn, hệ thống sẽ tạm khóa tính năng nhận diện khuôn mặt. Bạn sẽ nhận được email thông báo trước khi hết hạn để kịp thời gia hạn, đảm bảo hệ thống không bị gián đoạn.', 'text');
    } else if (lower.includes('khẩn cấp') || lower.includes('hỏa hoạn')) {
      this.pushBotMessage('Không. Hệ thống không tích hợp với báo cháy hay các hệ thống khẩn cấp khác. Vẫn có nút bấm thoát khẩn cấp bên trong để mở cửa thủ công.', 'text');
    } else if (lower.includes('chấm công')) {
      this.pushBotMessage('Không. ADSFO được thiết kế chỉ để kiểm soát cửa ra vào. Nếu doanh nghiệp cần chấm công, vui lòng sử dụng hệ thống khác chuyên về quản lý chấm công.', 'text');
    } else if (lower.includes('lưu trữ cục bộ') || lower.includes('on-premise')) {
      this.pushBotMessage('Không. Toàn bộ dữ liệu và xử lý được thực hiện trên hạ tầng đám mây. Chúng tôi chưa hỗ trợ giải pháp on-premise ở phiên bản hiện tại.', 'text');
    } else if (lower.includes('bổ sung thiết bị') || lower.includes('thêm nhân viên')) {
      this.pushBotMessage('Trước khi thanh toán, bạn có thể bổ sung gói dịch vụ nhỏ vào dịch vụ bạn chọn. Sau khi thanh toán, bạn không thể bổ sung được nữa.', 'text');
    } else if (lower.includes('nâng cấp gói dịch vụ')) {
      this.pushBotMessage('Có. Bạn có thể nâng cấp gói dịch vụ đang dùng lên gói cao hơn bất cứ lúc nào. Phí chênh lệch sẽ được tính theo thời gian còn lại của kỳ hạn hiện tại và sẽ được thanh toán ngay khi nâng cấp.', 'text');
    } else if (lower.includes('thay đổi gói dịch vụ')) {
      this.pushBotMessage('Được. Bạn có thể liên hệ bộ phận hỗ trợ để chuyển đổi. Thời gian và chi phí sẽ được điều chỉnh dựa trên phần còn lại của gói 6 tháng cũ. Tuy nhiên, hãy lưu ý mọi ưu đãi giá cần tuân thủ chính sách hiện hành.', 'text');
    } else if (lower.includes('hoàn tiền') || lower.includes('hoàn trả')) {
      this.pushBotMessage('Hiện tại, chúng tôi không hỗ trợ hoàn tiền sau khi bạn đã thanh toán. Bạn có thể tham khảo điều khoản sử dụng hoặc liên hệ bộ phận hỗ trợ để biết thêm chi tiết về trường hợp đặc biệt.', 'text');
    } else if (lower.includes('giới hạn số lượng người dùng')) {
      this.pushBotMessage('Tùy theo gói dịch vụ, sẽ có mức giới hạn khác nhau về số lượng người dùng và thiết bị. Bạn nên kiểm tra thông tin chi tiết của từng gói hoặc liên hệ với bộ phận kinh doanh để được tư vấn.', 'text');
    } else if (lower.includes('nhiều thiết bị') || lower.includes('giảm giá')) {
      this.pushBotMessage('Chúng tôi có chính sách ưu đãi khi bạn đăng ký số lượng thiết bị lớn hoặc nhiều cửa cùng lúc. Vui lòng liên hệ bộ phận kinh doanh để nhận thông tin báo giá và ưu đãi chi tiết.', 'text');
    } else if (lower.includes('thanh toán')) {
      this.pushBotMessage('Hiện tại, chúng tôi hỗ trợ thanh toán theo tháng, theo quý hoặc trả trước toàn bộ tùy theo gói cước. Tuy nhiên, một số gói khuyến mại hoặc gói đặc thù có thể yêu cầu thanh toán trước. Bạn nên xem kỹ điều khoản gói dịch vụ hoặc hỏi nhân viên kinh doanh.', 'text');
    } else if (lower.includes('gia hạn')) {
      this.pushBotMessage('Có. Hệ thống sẽ gửi email thông báo trước khi hết hạn một khoảng thời gian (thường là 7 ngày). Bạn cần tiến hành gia hạn trước khi hết hạn để đảm bảo không bị gián đoạn dịch vụ.', 'text');
    } else if (lower.includes('thay đổi phương thức thanh toán')) {
      this.pushBotMessage('Hoàn toàn được. Bạn chỉ cần truy cập mục “Thanh toán” trong trang quản trị, sau đó chọn phương thức thanh toán mới và cập nhật thông tin. Mọi thay đổi sẽ áp dụng cho kỳ thanh toán kế tiếp.', 'text');
    } else if (lower.includes('tạm ngưng')) {
      this.pushBotMessage('Chưa hỗ trợ tính năng tạm ngưng dịch vụ. Nếu bạn không muốn tiếp tục dùng, bạn có thể hủy gói. Khi cần dùng lại, bạn sẽ phải đăng ký dịch vụ mới, và dữ liệu cũ có thể không được khôi phục.', 'text');
    } else if (lower.includes('giới thiệu chung')) {
      this.pushBotMessage('Bạn muốn biết thêm về ADSFO? Hỏi tôi: "ADSFO là gì?"', 'text');
    } else if (lower.includes('mục tiêu và phạm vi')) {
      this.pushBotMessage('Bạn muốn biết mục tiêu hay phạm vi của ADSFO? Hãy hỏi cụ thể nhé!', 'text');
    } else if (lower.includes('tính năng chính')) {
      this.pushBotMessage('Hỏi tôi: "Hệ thống có những tính năng nổi bật nào?"', 'text');
    } else if (lower.includes('hạn chế và ngoại lệ')) {
      this.pushBotMessage('Bạn muốn biết hạn chế của hệ thống? Hỏi tôi cụ thể nhé!', 'text');
    } else if (lower.includes('thiết bị & triển khai')) {
      this.pushBotMessage('Hỏi tôi: "Cần sử dụng những thiết bị IoT nào cho hệ thống?"', 'text');
    } else if (lower.includes('bảo mật & quản trị')) {
      this.pushBotMessage('Hỏi tôi: "Hệ thống bảo mật dữ liệu như thế nào?"', 'text');
    } else if (lower.includes('vận hành & sử dụng')) {
      this.pushBotMessage('Hỏi tôi: "Làm thế nào để đăng ký khuôn mặt cho nhân viên mới?"', 'text');
    } else if (lower.includes('gói dịch vụ & gia hạn')) {
      this.pushBotMessage('Hỏi tôi: "Hệ thống có các gói dịch vụ nào?"', 'text');
    } else if (lower.includes('trường hợp khẩn cấp')) {
      this.pushBotMessage('Hỏi tôi: "Trong trường hợp khẩn cấp, cửa có tự động mở không?"', 'text');
    } else if (lower.includes('các câu hỏi khác')) {
      this.pushBotMessage('Bạn có câu hỏi nào khác? Hãy hỏi tôi nhé!', 'text');
    } else {
      this.pushBotMessage('Xin lỗi, tôi chưa hiểu yêu cầu của bạn. Vui lòng thử lại hoặc chọn một chủ đề từ danh sách.', 'topics', [
        'Giới thiệu chung',
        'Mục tiêu và phạm vi',
        'Tính năng chính',
        'Hạn chế và ngoại lệ',
        'Thiết bị & triển khai'
      ]);
    }
  }

  pushBotMessage(text: string, type: 'text' | 'topics', topics?: string[]): void {
    this.messages.push({
      sender: 'bot',
      text,
      timestamp: this.getCurrentTime(),
      type,
      topics
    });
  }

  getCurrentTime(): string {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // Cuộn xuống dưới cùng của khung chat
  private scrollToBottom(): void {
    setTimeout(() => {
      const chatContainer = document.querySelector('.chat-container');
      if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
      }
    }, 100); // Đợi DOM cập nhật
  }
}