import base64
import io

import qrcode


def generate_qr_png_bytes(data: str) -> bytes:
    """Generate a high-contrast QR code PNG using the Python qrcode library."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=3,
    )
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


def generate_qr_base64(data: str) -> str:
    """Return a data-URI PNG base64 string for direct embedding in <img> tags."""
    png_bytes = generate_qr_png_bytes(data)
    encoded = base64.b64encode(png_bytes).decode("ascii")
    return f"data:image/png;base64,{encoded}"
