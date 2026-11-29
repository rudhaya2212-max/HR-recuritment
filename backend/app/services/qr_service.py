import base64
import io
import qrcode
from app.config import settings


def generate_qr_data_uri(offer_uid: str, qr_token: str) -> str:
    """
    Generates a dynamic PNG QR code as a base64 data URI.
    Encodes only the public verification URL/token (never confidential candidate data).
    """
    verify_url = f"{settings.FRONTEND_URL}/qr-verify?uid={offer_uid}&token={qr_token}"
    qr = qrcode.QRCode(version=1, box_size=8, border=2)
    qr.add_data(verify_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"



def generate_qr_base64(data: str) -> str:
    """Generates a PNG QR code as a base64 data URI for any URL or token string."""
    qr = qrcode.QRCode(version=1, box_size=8, border=2)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"
