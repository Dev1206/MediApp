"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import type { MedicineItem } from "@/types/database";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#0891b2",
    paddingBottom: 12,
    marginBottom: 20,
  },
  hospitalName: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#0891b2",
  },
  hospitalAddress: {
    fontSize: 9,
    color: "#666",
    marginTop: 2,
  },
  rxSymbol: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#0891b2",
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    fontSize: 9,
    color: "#888",
  },
  value: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 8,
    color: "#333",
  },
  medRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingVertical: 6,
  },
  medHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#0891b2",
    paddingBottom: 4,
    marginBottom: 2,
  },
  medCell: {
    fontSize: 9,
  },
  medHeaderCell: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#666",
    textTransform: "uppercase",
  },
  col1: { width: "25%" },
  col2: { width: "15%" },
  col3: { width: "20%" },
  col4: { width: "15%" },
  col5: { width: "25%" },
  instructions: {
    marginTop: 12,
    padding: 10,
    backgroundColor: "#f5f5f5",
    borderRadius: 4,
  },
  instructionsLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#666",
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 40,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signature: {
    textAlign: "right",
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: "#333",
    width: 150,
    marginTop: 30,
    marginBottom: 4,
  },
});

interface PrescriptionPDFData {
  hospitalName: string;
  hospitalAddress?: string;
  doctorName: string;
  doctorSpecialization?: string;
  patientName: string;
  date: string;
  diagnosis: string;
  medicines: MedicineItem[];
  instructions?: string | null;
}

function PrescriptionDocument({ data }: { data: PrescriptionPDFData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.hospitalName}>{data.hospitalName}</Text>
          {data.hospitalAddress && (
            <Text style={styles.hospitalAddress}>{data.hospitalAddress}</Text>
          )}
        </View>

        {/* Patient & Doctor Info */}
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Patient</Text>
            <Text style={styles.value}>{data.patientName}</Text>
          </View>
          <View>
            <Text style={styles.label}>Date</Text>
            <Text style={styles.value}>{data.date}</Text>
          </View>
        </View>
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Doctor</Text>
            <Text style={styles.value}>
              Dr. {data.doctorName}
              {data.doctorSpecialization
                ? ` (${data.doctorSpecialization})`
                : ""}
            </Text>
          </View>
        </View>

        {/* Rx + Diagnosis */}
        <Text style={styles.rxSymbol}>Rx</Text>
        <View>
          <Text style={styles.label}>Diagnosis</Text>
          <Text style={{ fontSize: 11, marginTop: 2 }}>{data.diagnosis}</Text>
        </View>

        {/* Medicines Table */}
        <Text style={styles.sectionTitle}>Medicines</Text>
        <View style={styles.medHeader}>
          <Text style={[styles.medHeaderCell, styles.col1]}>Name</Text>
          <Text style={[styles.medHeaderCell, styles.col2]}>Dosage</Text>
          <Text style={[styles.medHeaderCell, styles.col3]}>Frequency</Text>
          <Text style={[styles.medHeaderCell, styles.col4]}>Duration</Text>
          <Text style={[styles.medHeaderCell, styles.col5]}>Instructions</Text>
        </View>
        {data.medicines.map((med, i) => (
          <View key={i} style={styles.medRow}>
            <Text style={[styles.medCell, styles.col1, { fontFamily: "Helvetica-Bold" }]}>
              {med.name}
            </Text>
            <Text style={[styles.medCell, styles.col2]}>{med.dosage}</Text>
            <Text style={[styles.medCell, styles.col3]}>{med.frequency}</Text>
            <Text style={[styles.medCell, styles.col4]}>{med.duration}</Text>
            <Text style={[styles.medCell, styles.col5]}>
              {med.instructions || "—"}
            </Text>
          </View>
        ))}

        {/* General Instructions */}
        {data.instructions && (
          <View style={styles.instructions}>
            <Text style={styles.instructionsLabel}>General Instructions</Text>
            <Text style={{ fontSize: 9 }}>{data.instructions}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={{ fontSize: 8, color: "#999" }}>
            Generated by MediApp
          </Text>
          <View style={styles.signature}>
            <View style={styles.signatureLine} />
            <Text style={{ fontSize: 9 }}>Dr. {data.doctorName}</Text>
            <Text style={{ fontSize: 8, color: "#666" }}>Signature</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function generatePrescriptionPDF(
  data: PrescriptionPDFData
): Promise<Blob> {
  const blob = await pdf(<PrescriptionDocument data={data} />).toBlob();
  return blob;
}

export function downloadPrescriptionPDF(data: PrescriptionPDFData) {
  generatePrescriptionPDF(data).then((blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `prescription-${data.patientName.replace(/\s+/g, "-")}-${data.date}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  });
}
