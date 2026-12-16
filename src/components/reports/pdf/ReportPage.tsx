import type { ReactNode } from "react";
import { Page, StyleSheet, Text } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 46,
    fontFamily: "ReportSans",
    fontSize: 10,
    color: "#243b36",
  },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    textAlign: "right",
    fontSize: 8,
    color: "#53675e",
  },
});

export function ReportPage({ children }: { children: ReactNode }) {
  return (
    <Page size="A4" style={styles.page}>
      {children}
      <Text
        fixed
        style={styles.pageNumber}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </Page>
  );
}
