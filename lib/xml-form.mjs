// XML form model: field definitions, filled values and XML serialisation.
export const FIELD_TYPES = Object.freeze([
  { id: "text", label: "Text" },
  { id: "textarea", label: "Long text" },
  { id: "number", label: "Number" },
  { id: "date", label: "Date" },
  { id: "email", label: "Email" },
  { id: "select", label: "Choice list" },
  { id: "checkbox", label: "Checkbox" },
]);

export function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function fieldName(label, index = 0) {
  const base = String(label ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || `field-${index + 1}`;
}

export function makeField(label, type = "text", index = 0) {
  return {
    id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: fieldName(label, index),
    label: label || `Field ${index + 1}`,
    type: FIELD_TYPES.some((t) => t.id === type) ? type : "text",
    required: false,
    options: type === "select" ? ["Option 1", "Option 2"] : [],
    placeholder: "",
  };
}

export function uniqueNames(fields) {
  const seen = new Map();
  return fields.map((field, index) => {
    const base = field.name || fieldName(field.label, index);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  });
}

export function buildFormXml({ formName = "form", title = "", fields = [], values = {} } = {}) {
  const names = uniqueNames(fields);
  const rows = fields.map((field, index) => {
    const value = values[field.id] ?? "";
    const attr = field.required ? ' required="true"' : "";
    const text = Array.isArray(value) ? value.join(", ") : value;
    return `    <field name="${escapeXml(names[index])}" type="${escapeXml(field.type)}"${attr}>\n      <label>${escapeXml(field.label)}</label>\n      <value>${escapeXml(text)}</value>\n    </field>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<${formName} title="${escapeXml(title)}">
${rows.join("\n")}
</${formName}>
`;
}

export function buildFormSchema({ formName = "form", title = "", fields = [] } = {}) {
  const names = uniqueNames(fields);
  const rows = fields.map((field, index) => {
    const required = field.required ? ' minOccurs="1"' : ' minOccurs="0"';
    return `      <xs:element name="${escapeXml(names[index])}" type="xs:string"${required}/>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="${escapeXml(formName)}">
    <xs:complexType>
      <xs:sequence>
${rows.join("\n")}
      </xs:sequence>
    </xs:complexType>
  </xs:element>
  <xs:annotation>
    <xs:documentation>${escapeXml(title)}</xs:documentation>
  </xs:annotation>
</xs:schema>
`;
}

export function missingRequired(fields, values = {}) {
  return fields.filter((field) => {
    if (!field.required) return false;
    const value = values[field.id];
    return Array.isArray(value) ? value.length === 0 : !String(value ?? "").trim();
  });
}
