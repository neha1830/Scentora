"""Send transactional email via SMTP (GoDaddy / support@balvarri.com)."""

import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr

from flask import current_app

DEFAULT_FROM_NAME = "Balvarri Support"


def _from_name() -> str:
    return current_app.config.get("MAIL_FROM_NAME", DEFAULT_FROM_NAME)


def _support_email() -> str:
    return current_app.config.get("MAIL_FROM") or current_app.config.get("SMTP_USER", "support@balvarri.com")


def _signature_text() -> str:
    email = _support_email()
    return f"""

--
MUKHTAR AHMAD
Owner | Balvarri

✉ {email}
🌐 https://balvarri.com/

Customer Support: Mon–Sat, 10 AM–7 PM"""


def _signature_html() -> str:
    email = _support_email()
    return f"""
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e8e8e8;font-family:Georgia,'Times New Roman',serif;color:#444;font-size:13px;line-height:1.7;">
      <p style="margin:0 0 2px;color:#1a1a1a;font-size:14px;font-weight:bold;letter-spacing:0.06em;">MUKHTAR AHMAD</p>
      <p style="margin:0 0 14px;color:#666;font-size:13px;">Owner | Balvarri</p>
      <p style="margin:0 0 4px;">
        <span style="color:#b8860b;">✉</span>
        <a href="mailto:{email}" style="color:#444;text-decoration:none;">{email}</a>
      </p>
      <p style="margin:0 0 14px;">
        <span style="color:#b8860b;">🌐</span>
        <a href="https://balvarri.com/" style="color:#b8860b;text-decoration:none;">https://balvarri.com/</a>
      </p>
      <p style="margin:0;color:#888;font-size:12px;">Customer Support: Mon–Sat, 10 AM–7 PM</p>
    </div>
    """


def _with_signature(text_body: str | None, html_body: str) -> tuple[str, str]:
    sig_text = _signature_text()
    text = (text_body or "").rstrip() + sig_text
    html = html_body.rstrip() + _signature_html()
    return text, html


def _smtp_send(host: str, port: int, user: str, password: str, mail_from: str, to: str, raw_msg: str) -> None:
    ctx = ssl.create_default_context()
    errors: list[str] = []

    attempts = []
    if port == 465:
        attempts.append((host, 465, "ssl"))
        attempts.append((host, 587, "starttls"))
    elif port == 587:
        attempts.append((host, 587, "starttls"))
        attempts.append((host, 465, "ssl"))
    else:
        attempts.append((host, port, "starttls"))
        attempts.append((host, 465, "ssl"))
        attempts.append((host, 587, "starttls"))

    seen = set()
    for h, p, mode in attempts:
        key = (h, p, mode)
        if key in seen:
            continue
        seen.add(key)
        try:
            if mode == "ssl":
                with smtplib.SMTP_SSL(h, p, timeout=15, context=ctx) as server:
                    server.ehlo()
                    server.login(user, password)
                    server.sendmail(mail_from, [to], raw_msg)
            else:
                with smtplib.SMTP(h, p, timeout=15) as server:
                    server.ehlo()
                    server.starttls(context=ctx)
                    server.ehlo()
                    server.login(user, password)
                    server.sendmail(mail_from, [to], raw_msg)
            return
        except Exception as exc:
            errors.append(f"{h}:{p}/{mode} -> {exc}")

    raise RuntimeError("; ".join(errors))


def send_email(
    to: str,
    subject: str,
    html_body: str,
    text_body: str | None = None,
    *,
    include_signature: bool = True,
    from_name: str | None = None,
) -> None:
    cfg = current_app.config
    host = cfg.get("SMTP_HOST")
    port = int(cfg.get("SMTP_PORT", 587))
    user = cfg.get("SMTP_USER")
    password = cfg.get("SMTP_PASSWORD")
    mail_from = cfg.get("MAIL_FROM", user)
    sender_name = from_name or cfg.get("MAIL_FROM_NAME", DEFAULT_FROM_NAME)

    if not host or not user or not password:
        raise RuntimeError("Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD.")

    if include_signature:
        text_body, html_body = _with_signature(text_body, html_body)

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = formataddr((sender_name, mail_from))
    msg["To"] = to
    if text_body:
        msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    _smtp_send(host, port, user, password, mail_from, to, msg.as_string())


def send_verification_otp(to: str, otp: str) -> None:
    subject = "Verify your Balvarri email"
    text = f"Your Balvarri verification code is {otp}. It expires in 10 minutes."
    html = f"""
    <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
      <p style="letter-spacing: 0.2em; text-transform: uppercase; color: #b8860b; font-size: 12px;">Balvarri</p>
      <h2 style="font-weight: normal; letter-spacing: 0.05em;">Verify your email</h2>
      <p style="color: #555; line-height: 1.6;">Use this code to complete your account registration:</p>
      <p style="font-size: 32px; letter-spacing: 0.35em; font-weight: bold; color: #1a1a1a; margin: 24px 0;">{otp}</p>
      <p style="color: #888; font-size: 13px;">This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>
    </div>
    """
    send_email(to, subject, html, text)


def send_login_otp(to: str, otp: str) -> None:
    subject = "Your Balvarri login code"
    text = f"Your Balvarri login code is {otp}. It expires in 10 minutes."
    html = f"""
    <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
      <p style="letter-spacing: 0.2em; text-transform: uppercase; color: #b8860b; font-size: 12px;">Balvarri</p>
      <h2 style="font-weight: normal; letter-spacing: 0.05em;">Secure checkout login</h2>
      <p style="color: #555; line-height: 1.6;">Use this code to continue checkout and unlock your saved details:</p>
      <p style="font-size: 32px; letter-spacing: 0.35em; font-weight: bold; color: #1a1a1a; margin: 24px 0;">{otp}</p>
      <p style="color: #888; font-size: 13px;">This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>
    </div>
    """
    send_email(to, subject, html, text)
