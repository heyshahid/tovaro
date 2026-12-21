import os, ssl, smtplib, logging
from email.message import EmailMessage
from fastapi import HTTPException
from email_validator import validate_email

SITE = os.getenv("APP_URL", "http://localhost:3000").rstrip("/")


def send(address, subject, text, unsubscribe=None, message_id=None):
    if not all(
        os.getenv(k) for k in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM")
    ):
        raise HTTPException(503, "Email delivery unavailable")
    msg = EmailMessage()
    msg["From"] = os.environ["MAIL_FROM"]
    msg["To"] = validate_email(address, check_deliverability=False).normalized
    msg["Subject"] = subject
    if message_id:
        msg["Message-ID"] = message_id
    if unsubscribe:
        msg["List-Unsubscribe"] = f"<{unsubscribe}>"
        msg["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click"
    msg.set_content(text)
    with smtplib.SMTP(
        os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "587")), timeout=12
    ) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        smtp.send_message(msg)


def notify(email, path, token):
    try:
        send(
            email,
            "Tovaro · " + path.replace("-", " "),
            f"Open this private link to continue:\n{SITE}/{path}#token={token}\nIgnore this email if you did not request it. Contact sam@zotirlabs.com for help.",
        )
        return True
    except Exception:
        logging.warning("Transactional delivery unavailable for %s", path)
        return False
