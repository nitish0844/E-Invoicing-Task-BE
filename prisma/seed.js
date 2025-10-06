import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const fields = [
    { field: "id", label: "ID", type: "string", interface: "TEXT" },
    { field: "uploadId", label: "Upload ID", type: "string", interface: "TEXT" },
    { field: "fileName", label: "File Name", type: "string", interface: "TEXT" },
    { field: "format", label: "Format", type: "string", interface: "TEXT" },
    { field: "schemaMatch", label: "Schema Match", type: "json", interface: "CODE" },
    { field: "ruleChecks", label: "Rule Checks", type: "json", interface: "CODE" },
    { field: "readinessLabel", label: "Readiness Label", type: "string", interface: "TEXT" },
    { field: "scores", label: "Scores", type: "json", interface: "CODE" },
    { field: "dataPreview", label: "Data Preview", type: "json", interface: "CODE" },
    { field: "createdAt", label: "Created At", type: "datetime", interface: "DATETIME" },
  ];

  for (const [idx, f] of fields.entries()) {
    await prisma.collectionsField.upsert({
      where: {
        collection_field_unique: {
          collection: "readiness_report",
          field: f.field,
        },
      },
      update: {
        ...f,
        sort: idx + 1,
      },
      create: {
        collection: "readiness_report",
        field: f.field,
        label: f.label,
        type: f.type,
        interface: f.interface,
        is_required: false,
        hidden: false,
        readonly: false,
        sort: idx + 1,
        width: "half",
        length: 255,
      },
    });
  }

  console.log("✅ readiness_report fields inserted/updated successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding fields:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
