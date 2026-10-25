<div align="center">
  
# 🛡️ The Privacy Toolkit

*Take back control of your digital footprint with simple, powerful, and accessible privacy tools.*

</div>

---

### 🌐 Live Links
- **Application:** [theprivacytoolkit.netlify.app](https://theprivacytoolkit.netlify.app/)
- **API Endpoint:** [the-privacy-toolkit.onrender.com](https://the-privacy-toolkit.onrender.com)

---

### ✨ What Can You Do With This Toolkit?

> **Your data is your business. This toolkit provides utilities for protecting your information, hiding sensitive data, and maintaining online anonymity.**

*   🔐 **Hide Secrets (Steganography Encode):** Securely encode password-protected hidden messages inside ordinary image files. To anyone else, it just looks like a normal picture.
*   🔍 **Extract Secrets (Steganography Decode):** Decode and read hidden messages from images that have been previously encoded.
*   👁️ **View Hidden Data (Metadata Viewer):** Upload an image to see exactly what invisible EXIF data (like GPS location, camera model, and exact time taken) is attached to it.
*   🧼 **Scrub Your Images (Metadata Remover):** Permanently strip all identifying metadata from your photos before sharing them online, ensuring your location and device info remain strictly private.
*   ⏳ **Burn Notes:** One-time, self-destructing notes. Encrypted in your browser (AES-GCM); the key lives only in the link's `#fragment`, so the server stores ciphertext it can't read. Expires after 1h / 24h / 7d or on first read.

---

### 🧪 Development

```bash
# backend
cd backend && pip install -r requirements.txt -r requirements-dev.txt && python -m pytest -q
# frontend
cd frontend && npm ci && npm run dev
```

---

<div align="center">
  <b>Built by Yagnik Trivedi</b>
</div>
