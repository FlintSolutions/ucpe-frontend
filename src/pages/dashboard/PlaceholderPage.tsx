import DashboardLayout from "./DashboardLayout";
import { useTheme } from "../../context/ThemeContext";

export default function PlaceholderPage({ title }: { title: string }) {
  const { t } = useTheme();
  return (
    <DashboardLayout>
      <div style={{ padding: "40px 32px" }}>
        <h1 style={{
          margin: "0 0 8px", fontSize: "22px", fontWeight: 600,
          color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em",
        }}>
          {title}
        </h1>
        <p style={{ margin: 0, fontSize: "12px", color: t.muted, fontFamily: "inherit" }}>
          Cette section sera disponible prochainement.
        </p>
      </div>
    </DashboardLayout>
  );
}