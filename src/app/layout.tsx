import "./globals.css"
export const metadata = {
  title: "Company Story · FileSure assessment",
  description: "Explore reported accounts, corporate changes and original filings.",
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  )
}
