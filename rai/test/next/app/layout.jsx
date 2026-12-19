import "./globals.css";
export default function Layout({ children }) {
  return (
    <html lang="en" data-rai-theme="light">
      <body>{children}</body>
    </html>
  );
}
