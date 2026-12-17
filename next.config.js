/** @type {import('next').NextConfig} */
module.exports = {
  // exceljs -> unzipper punya require() opsional (@aws-sdk/client-s3) yang tidak bisa di-bundle Turbopack.
  // Dijalankan sebagai paket Node biasa saja (dipakai route Excel di sisi server).
  serverExternalPackages: ['exceljs', 'unzipper'],
};
