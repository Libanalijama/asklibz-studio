#!/usr/bin/env python3
"""Lightweight Gmail IMAP reader & SMTP sender using Python stdlib (zero external deps)."""
import email
from email.header import decode_header
from email.message import EmailMessage
from email.utils import parseaddr
import imaplib
import json
import smtplib
import sys
from datetime import datetime, timedelta


def decode_str(raw_val):
    if not raw_val:
        return ""
    parts = decode_header(raw_val)
    out = []
    for chunk, enc in parts:
        if isinstance(chunk, bytes):
            out.append(chunk.decode(enc or "utf-8", errors="replace"))
        else:
            out.append(str(chunk))
    return "".join(out).strip()


def extract_plain_body(msg):
    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            disp = str(part.get("Content-Disposition") or "")
            if ctype == "text/plain" and "attachment" not in disp.lower():
                payload = part.get_payload(decode=True)
                if payload:
                    charset = part.get_content_charset() or "utf-8"
                    return payload.decode(charset, errors="replace").strip()
        return ""
    payload = msg.get_payload(decode=True)
    if not payload:
        return ""
    charset = msg.get_content_charset() or "utf-8"
    return payload.decode(charset, errors="replace").strip()


def fetch_recent_unread(cfg):
    addr = cfg["gmailAddress"].strip()
    pwd = cfg["gmailAppPassword"].replace(" ", "").strip()
    days = int(cfg.get("daysBack", 7))
    since_str = (datetime.utcnow() - timedelta(days=days)).strftime("%d-%b-%Y")

    mail = imaplib.IMAP4_SSL("imap.gmail.com", 993, timeout=20)
    try:
        mail.login(addr, pwd)
        mail.select("INBOX", readonly=True)
        status, data = mail.search(None, f'(UNSEEN SINCE "{since_str}")')
        if status != "OK" or not data or not data[0]:
            return {"emails": []}

        ids = data[0].split()[-25:]  # inspect up to 25 most recent unread
        results = []
        for msg_id in reversed(ids):
            st, msg_data = mail.fetch(msg_id, "(BODY.PEEK[])")
            if st != "OK" or not msg_data or not msg_data[0]:
                continue
            raw_bytes = msg_data[0][1]
            if not isinstance(raw_bytes, (bytes, bytearray)):
                continue
            msg = email.message_from_bytes(raw_bytes)
            from_name, from_email = parseaddr(decode_str(msg.get("From", "")))
            subject = decode_str(msg.get("Subject", ""))
            message_id = (msg.get("Message-ID") or f"uid-{msg_id.decode()}").strip()
            body = extract_plain_body(msg)[:2500]
            results.append({
                "messageId": message_id,
                "fromName": from_name or from_email,
                "fromEmail": from_email,
                "subject": subject,
                "date": msg.get("Date", ""),
                "body": body,
            })
        return {"emails": results}
    finally:
        try:
            mail.logout()
        except Exception:
            pass


def send_reply(cfg):
    addr = cfg["gmailAddress"].strip()
    pwd = cfg["gmailAppPassword"].replace(" ", "").strip()

    msg = EmailMessage()
    msg["From"] = addr
    msg["To"] = cfg["toEmail"].strip()
    msg["Subject"] = cfg["subject"].strip()
    if cfg.get("inReplyTo"):
        msg["In-Reply-To"] = cfg["inReplyTo"]
        msg["References"] = cfg["inReplyTo"]
    msg.set_content(cfg["body"])

    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as smtp:
        smtp.login(addr, pwd)
        smtp.send_message(msg)

    return {"sent": True}


def main():
    payload = json.loads(sys.stdin.read() or "{}")
    action = payload.get("action", "fetch")
    try:
        if action == "fetch":
            out = fetch_recent_unread(payload)
        elif action == "send":
            out = send_reply(payload)
        else:
            raise ValueError(f"Unknown action: {action}")
        print(json.dumps(out))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
