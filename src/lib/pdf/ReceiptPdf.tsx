import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { TxReceipt } from "@/lib/types";
import { NETWORKS } from "@/lib/networks";
import { amountInRupeesWords, formatAmount, formatInr } from "@/lib/format";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, color: "#1a1a1a", fontFamily: "Helvetica" },
  brand: { fontSize: 9, letterSpacing: 2, color: "#a89f92", textTransform: "uppercase" },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", marginTop: 4, color: "#f5efe6" },
  headerBand: { backgroundColor: "#211d19", borderRadius: 12, padding: 18 },
  headerRow: { flexDirection: "row" as const, justifyContent: "space-between" as const, marginTop: 6 },
  amountValue: { fontSize: 22, fontFamily: "Helvetica-Bold" },
  perforation: { borderTop: "1 dashed #d6d3d1", marginTop: 20, paddingTop: 14 },
  status: { fontSize: 11, fontFamily: "Helvetica-Bold", textTransform: "uppercase" },
  section: { marginTop: 18 },
  label: { fontSize: 8, letterSpacing: 1.5, color: "#78716c", textTransform: "uppercase", marginBottom: 3 },
  value: { fontSize: 12 },
  mono: { fontSize: 9 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  col: { width: "48%" },
  box: { border: "1 solid #e7e5e4", borderRadius: 8, padding: 12 },
  dashed: { border: "1 dashed #d6d3d1", borderRadius: 8, padding: 12 },
  footer: { marginTop: 24, fontSize: 8, color: "#78716c", lineHeight: 1.5 },
  link: { color: "#c2410c" },
});

function Row({ label, children }: { label: string; children: string }) {
  return (
    <View style={styles.col}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{children}</Text>
    </View>
  );
}

export function ReceiptPdf({
  receipt,
  purpose,
}: {
  receipt: TxReceipt;
  purpose: string;
}) {
  const network = NETWORKS[receipt.network];
  const words = amountInRupeesWords(receipt.amountInInr);
  const feeXlm = receipt.feeCharged
    ? `${Number(receipt.feeCharged) / 10_000_000} XLM`
    : "";

  return (
    <Document
      title={`PayTrack receipt ${receipt.hash.slice(0, 12)}`}
      author="PayTrack INR"
      subject="Stellar payment receipt"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBand}>
          <Text style={styles.brand}>PayTrack INR — Payment receipt</Text>
          <View style={styles.headerRow}>
            <Text style={styles.title}>
              {network.label}
              {receipt.network === "testnet" ? " (demo)" : ""}
            </Text>
            <Text style={[styles.status, { color: "#f5efe6" }]}>{receipt.status}</Text>
          </View>
        </View>

        <View style={[styles.section, styles.box]}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Amount</Text>
              <Text style={styles.amountValue}>
                {formatAmount(receipt.amount, receipt.asset.code)}
              </Text>
            </View>
            <Row label="Timestamp (IST)">{receipt.timestampIst}</Row>
          </View>
          <View style={styles.row}>
            <Row label="INR estimate">{formatInr(receipt.amountInInr)}</Row>
            <Row label="Timestamp (UTC)">{`${receipt.timestampUtc} UTC`}</Row>
          </View>
          {words ? <Text style={{ fontSize: 10 }}>{words}</Text> : null}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>From</Text>
              <Text style={styles.mono}>{receipt.from}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>To</Text>
              <Text style={styles.mono}>{receipt.to}</Text>
            </View>
          </View>
          <View style={styles.row}>
            <Row label="Asset">
              {receipt.asset.type === "native"
                ? "XLM"
                : receipt.asset.issuer
                  ? `${receipt.asset.code} (${receipt.asset.issuer})`
                  : receipt.asset.code}
            </Row>
            <Row label="Ledger">{String(receipt.ledger)}</Row>
          </View>
          <View style={styles.row}>
            <Row label="Network passphrase">{network.passphrase}</Row>
            {feeXlm ? <Row label="Network fee">{feeXlm}</Row> : <Row label="Operations">{String(receipt.operationCount ?? "")}</Row>}
          </View>
          {receipt.memo ? (
            <View style={styles.row}>
              <Row label={`On-chain memo (${receipt.memoType})`}>{receipt.memo}</Row>
              <Row label="Operations">{String(receipt.operationCount ?? "")}</Row>
            </View>
          ) : null}
          <View style={{ marginBottom: 8 }}>
            <Text style={styles.label}>Transaction hash</Text>
            <Text style={styles.mono}>{receipt.hash}</Text>
          </View>
        </View>
        <View style={styles.perforation} />
        <View>
            <Text style={styles.label}>Verify on explorer</Text>
            <Text style={[styles.mono, styles.link]}>
              {network.explorerTxUrl(receipt.hash)}
            </Text>
        </View>

        <View style={[styles.section, styles.dashed]}>
          <Text style={styles.label}>Purpose</Text>
          <Text>{purpose.trim() ? purpose : "Not provided"}</Text>
        </View>

        <Text style={styles.footer}>
          INR values are estimates using provider FX rates. Not a bank or on-ramp
          quote, and not a tax invoice or FIRA/FIRC.
          {receipt.fxRateInfo
            ? ` FX snapshot (${receipt.fxRateInfo.rateMode === "historical" ? "on transaction date" : "at lookup time"}): base ${receipt.fxRateInfo.baseAsset}` +
              (typeof receipt.fxRateInfo.baseToUsd === "number"
                ? ` ${receipt.fxRateInfo.baseToUsd} USD via ${receipt.fxRateInfo.baseToUsdSource ?? "provider"}`
                : "") +
              `, USD to INR ${receipt.fxRateInfo.usdToInr} via ${receipt.fxRateInfo.usdToInrSource ?? "provider"}, as of ${receipt.fxRateInfo.asOf}.`
            : ""}
        </Text>
      </Page>
    </Document>
  );
}
