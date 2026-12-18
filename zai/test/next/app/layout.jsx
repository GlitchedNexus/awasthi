import "./globals.css";
export default function Layout({ children }) {
  return (
    <html lang="en" data-zai-theme="light">
      <body>{children}</body>
    </html>
  );
}
