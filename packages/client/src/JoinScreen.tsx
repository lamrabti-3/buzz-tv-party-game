import { useState, type FormEvent } from "react";

export function JoinScreen({
  onJoin,
  error,
  initialCode = "",
}: {
  readonly onJoin: (code: string) => void;
  readonly error?: string | null;
  readonly initialCode?: string;
}) {
  const [code, setCode] = useState(initialCode);
  const trimmed = code.trim().toUpperCase();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed) onJoin(trimmed);
  };

  return (
    <main dir="rtl" lang="ar" style={styles.screen}>
      <div style={styles.brand}>LAMRABTI CONSOLE</div>
      <div style={styles.icon}>📺</div>
      <h1 style={styles.title}>انضم إلى اللعبة</h1>
      <p style={styles.hint}>امسح رمز QR من شاشة التلفاز، أو أدخل رمز الغرفة هنا.</p>
      <form onSubmit={submit} style={styles.form}>
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="ABC123"
          aria-label="رمز الغرفة"
          autoFocus
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={12}
          style={styles.input}
        />
        <button type="submit" disabled={!trimmed} style={{ ...styles.button, opacity: trimmed ? 1 : 0.45 }}>
          انضم الآن
        </button>
      </form>
      {error && <div role="alert" style={styles.error}>{error}</div>}
      <div style={styles.footer}>اللعب المحلي • لا حساب • لا اشتراك</div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  screen: { minHeight: "100dvh", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: 24, background: "radial-gradient(circle at top, #24202a, #08090C 68%)", color: "#F5F5F6", fontFamily: "system-ui, sans-serif", textAlign: "center" },
  brand: { color: "#D9B45B", fontSize: 15, fontWeight: 900, letterSpacing: 1.6, direction: "ltr" },
  icon: { fontSize: 48, marginTop: 38 },
  title: { fontSize: 27, margin: "10px 0 5px", fontWeight: 900 },
  hint: { color: "#A6A7AF", fontSize: 14, lineHeight: 1.7, maxWidth: 340, margin: "8px 0 22px" },
  form: { display: "flex", flexDirection: "column", gap: 12, width: "min(100%, 340px)" },
  input: { width: "100%", boxSizing: "border-box", padding: "16px 14px", borderRadius: 12, border: "1px solid #4A4B54", background: "#15161D", color: "#FFFFFF", fontSize: 24, letterSpacing: 5, textAlign: "center", direction: "ltr", outline: "none" },
  button: { padding: "15px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #F4D47E, #BD9139)", color: "#17130A", fontSize: 16, fontWeight: 900 },
  error: { color: "#FCA5A5", marginTop: 18, fontSize: 13 },
  footer: { color: "#62646D", fontSize: 10, marginTop: 52, letterSpacing: 1 },
};
