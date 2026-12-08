import { Suspense } from "react";
import WriteEditor from "../../components/WriteEditor";

export const metadata = { title: "ALIMXL Write" };

function Loading() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#e9f4ec", color: "#04290f", fontFamily: "system-ui, sans-serif" }}>
      <p style={{ fontSize: 18, fontWeight: 600 }}>Loading ALIMXL Write…</p>
    </main>
  );
}

export default function WritePage() {
  return (
    <Suspense fallback={<Loading />}>
      <WriteEditor />
    </Suspense>
  );
}
