import { Document, Link, StyleSheet, Text, View } from "@react-pdf/renderer";

import { ReportPage } from "../../reports/pdf/ReportPage";
import { formatPdoNumber, PDO_NOT_RECORDED } from "../pdo-profile";
import type { PdoReportModel } from "./build-report";

const styles = StyleSheet.create({
  eyebrow: { fontSize: 8, color: "#53675e", marginBottom: 3 },
  title: { fontSize: 22, fontWeight: 700, marginTop: 10, marginBottom: 6 },
  subtitle: { fontSize: 10, marginBottom: 6 },
  heading: { fontSize: 13, fontWeight: 700, marginTop: 18, marginBottom: 8 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#dce4df",
    paddingVertical: 7,
  },
  label: { width: "45%", color: "#53675e", paddingRight: 12 },
  value: { width: "55%" },
  list: { fontSize: 9, lineHeight: 1.6 },
  link: { fontSize: 9, color: "#970429", marginTop: 10 },
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} wrap={false}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function FullList({
  title,
  items,
}: {
  title: string;
  items: readonly string[];
}) {
  return (
    <View>
      <Text style={styles.heading} minPresenceAhead={28}>
        {title}
        {items.length ? ` (${formatPdoNumber(items.length)})` : ""}
      </Text>
      <Text style={styles.list} orphans={3} widows={3}>
        {items.length ? items.join(" · ") : PDO_NOT_RECORDED}
      </Text>
    </View>
  );
}

export function PdoReportPdf({ model }: { model: PdoReportModel }) {
  const { profile, exportedAt } = model;
  return (
    <Document
      title={`PDO profile · ${profile.name}`}
      author="WINEMAP"
      language="en"
    >
      <ReportPage>
        <Text style={styles.eyebrow}>PROTECTED DESIGNATION OF ORIGIN</Text>
        <Text style={styles.eyebrow}>{profile.id}</Text>
        <Text style={styles.title}>{profile.name}</Text>
        <Text style={styles.subtitle}>{profile.country}</Text>
        <Text style={styles.eyebrow}>Wine types</Text>
        <Text style={styles.subtitle}>
          {profile.categories.join(" · ") || PDO_NOT_RECORDED}
        </Text>
        <Text style={styles.eyebrow}>Exported {exportedAt}</Text>
        <Text style={styles.heading} minPresenceAhead={40}>
          Production requirements
        </Text>
        {profile.production.map((metric) => (
          <Field
            key={metric.id}
            label={metric.label}
            value={
              metric.value === null
                ? PDO_NOT_RECORDED
                : `${formatPdoNumber(metric.value)} ${metric.unit}`
            }
          />
        ))}
        <Field
          label="Irrigation"
          value={profile.irrigation ?? PDO_NOT_RECORDED}
        />
        <Text style={styles.heading} minPresenceAhead={40}>
          Registration & sources
        </Text>
        <Field
          label="Registered"
          value={profile.registration ?? PDO_NOT_RECORDED}
        />
        <Field
          label="Amendment"
          value={profile.amendment ?? PDO_NOT_RECORDED}
        />
        {profile.sourceUrl && (
          <Link src={profile.sourceUrl} style={styles.link}>
            View record in eAmbrosia
          </Link>
        )}
        <FullList title="OIV varieties" items={profile.varietiesOiv} />
        <FullList title="Other varieties" items={profile.otherVarieties} />
        <FullList title="Municipalities" items={profile.municipalities} />
      </ReportPage>
    </Document>
  );
}
