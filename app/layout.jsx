import "./style.css";
export const metadata = { title: "Folio · Tuition billing" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
