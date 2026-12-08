import JSZip from "jszip";

/**
 * Every entry's timestamp, fixed so that building a file twice gives the same bytes and
 * the test can tell whether the committed copy is out of date.
 */
const FIXED_ENTRY_DATE = new Date("2026-01-01T00:00:00Z");

/** The `docProps/core.xml` dates, fixed for the same reason. */
const OFFICE_FILE_CREATED_AT = "2026-01-01T00:00:00Z";

/**
 * Zip an Office Open XML package (`.xlsx`, `.docx`) from its parts, keyed by path.
 * `[Content_Types].xml` goes first, as Office expects.
 */
export async function zipOfficePackage(
  parts: Record<string, string>,
): Promise<Uint8Array> {
  const zip = new JSZip();

  for (const [path, content] of Object.entries(parts)) {
    zip.file(path, content, { date: FIXED_ENTRY_DATE, createFolders: false });
  }

  return await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
}

/** Escape text for an XML text node or a double-quoted attribute. */
export function escapeXml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface CorePropertiesXmlParams {
  title: string;
  description: string;
}

/** `docProps/core.xml`, shared by both formats. */
export function corePropertiesXml({
  title,
  description,
}: CorePropertiesXmlParams) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(title)}</dc:title><dc:description>${escapeXml(description)}</dc:description><dc:creator>EasyInvoicePDF</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${OFFICE_FILE_CREATED_AT}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${OFFICE_FILE_CREATED_AT}</dcterms:modified></cp:coreProperties>`;
}
