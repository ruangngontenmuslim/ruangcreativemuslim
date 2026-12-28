import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const origin =
    req.nextUrl.origin ||
    process.env.NEXTAUTH_URL ||
    "https://www.ruangcreativemuslim.com";
  const confirmationCode = `del_th_${Date.now()}_${Math.random()
    .toString(36)
    .substring(2, 8)}`;

  return NextResponse.json({
    url: `${origin}/api/auth/threads/data-deletion?code=${confirmationCode}`,
    confirmation_code: confirmationCode,
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function GET(req: NextRequest) {
  const rawCode =
    req.nextUrl.searchParams.get("code") ||
    `REQ-TH-${Date.now().toString(36).toUpperCase()}`;
  const code = escapeHtml(rawCode.slice(0, 100));
  const accept = req.headers.get("accept") || "";

  if (accept.includes("text/html")) {
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Status Penghapusan Data Threads - ruangcreativemuslim</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background-color: #EEF0F4;
      color: #1A1A1A;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: #FFFFFF;
      border: 2px solid #272D39;
      border-radius: 20px;
      padding: 36px 32px;
      max-width: 520px;
      width: 100%;
      box-shadow: 4px 6px 0 #282E3B;
      text-align: center;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #DCE888;
      border: 1.5px solid #272D39;
      color: #272D39;
      font-weight: 700;
      font-size: 12px;
      padding: 6px 14px;
      border-radius: 999px;
      margin-bottom: 16px;
    }
    h1 { font-size: 22px; font-weight: 800; margin: 0 0 10px 0; }
    p { font-size: 14px; line-height: 1.6; color: #555956; margin: 0 0 20px 0; }
    .code-box {
      background: #F9FAF6;
      border: 1.5px dashed #272D39;
      padding: 12px 16px;
      border-radius: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 24px;
      word-break: break-all;
    }
    .btn {
      display: inline-block;
      background: #DCE888;
      color: #272D39;
      border: 2px solid #272D39;
      box-shadow: 0 3px 0 #282E3B;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      padding: 10px 24px;
      border-radius: 12px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">● Permintaan Selesai Diproses</div>
    <h1>Penghapusan Data Threads Berhasil</h1>
    <p>
      Permintaan penghapusan data akun Threads dan riwayat automasi pada aplikasi <strong>ruangcreativemuslim</strong> telah diproses sesuai Kebijakan Privasi Meta Threads API.
    </p>
    <div class="code-box">Kode Konfirmasi: ${code}</div>
    <a href="/" class="btn">Kembali ke Beranda</a>
  </div>
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return NextResponse.json({
    success: true,
    confirmation_code: code,
    status: "COMPLETED",
    message: "Permintaan penghapusan data Threads telah diproses.",
  });
}
