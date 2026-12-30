package com.animationstudio.modules.authentication.service;

import java.nio.charset.StandardCharsets;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

/**
 * Sends single-use password reset links via configured SMTP (Gmail App Password by default).
 * Never logs the raw reset token or credentials.
 */
@Service
public class PasswordResetMailService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailService.class);

    private final JavaMailSender mailSender;
    private final String from;
    private final String resetPageUrl;
    private final boolean enabled;

    public PasswordResetMailService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:}") String from,
            @Value("${app.mail.reset-page-url:http://localhost:3031/reset-password}") String resetPageUrl,
            @Value("${app.mail.enabled:false}") boolean enabled) {
        this.mailSender = mailSender;
        this.from = from;
        this.resetPageUrl = resetPageUrl;
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled && from != null && !from.isBlank();
    }

    public void sendResetLink(String to, String rawToken) {
        if (!isEnabled()) {
            log.warn("Password reset mail is not configured; no email was sent");
            return;
        }
        String link = resetPageUrl + "?token=" + java.net.URLEncoder.encode(rawToken, StandardCharsets.UTF_8);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject("Đặt lại mật khẩu — AI Animation Studio");
            helper.setText(buildBody(link), true);
            mailSender.send(message);
            log.info("Password reset email sent");
        } catch (MessagingException ex) {
            log.error("Failed to send password reset email", ex);
            throw new IllegalStateException("MAIL_SEND_FAILED", ex);
        }
    }

    private String buildBody(String link) {
        String safeLink = link.replace("&", "&amp;").replace("\"", "&quot;").replace("<", "&lt;");
        return """
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
                  <h2 style="color:#0284c7">Đặt lại mật khẩu — AI Animation Studio</h2>
                  <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
                  <p>Mã đặt lại chỉ dùng được một lần và hết hạn sau <strong>15 phút</strong>.</p>
                  <p style="margin:24px 0">
                    <a href="%s" style="background:#0284c7;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">
                      Đặt lại mật khẩu
                    </a>
                  </p>
                  <p>Nếu nút không hoạt động, sao chép liên kết sau vào trình duyệt:<br>
                    <a href="%s">%s</a>
                  </p>
                  <p style="color:#64748b;font-size:13px">Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
                </div>
                """.formatted(safeLink, safeLink, safeLink);
    }
}
