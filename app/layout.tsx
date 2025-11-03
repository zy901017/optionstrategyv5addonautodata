export const metadata = { title: "Option Strategy Dashboard v2.3.8", description: "Fix net Greeks: short leg auto sign" };
export default function RootLayout({ children }: { children: React.ReactNode }){
  return (
    <html lang="zh-CN">
      <head><meta charSet="utf-8" /></head>
      <body style={{background:'#0f172a', color:'#e2e8f0', fontFamily:'ui-sans-serif,system-ui'}}> {children} </body>
    </html>
  );
}
