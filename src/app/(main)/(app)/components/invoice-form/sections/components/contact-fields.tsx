import type { BuyerData, SellerData } from "@/app/schema";

interface ContactFieldsProps {
  contact: SellerData | BuyerData;
}

/** Every filled-in field of the entry, with the ones hidden in the PDF marked so. */
export function ContactFields({ contact }: ContactFieldsProps) {
  const fields = getContactFields(contact);

  return (
    <dl className="space-y-1.5 border-t border-slate-200 bg-slate-50/60 px-3 py-2 text-xs">
      {fields.map(({ field, label, value, isHidden }) => {
        return (
          <div
            key={field}
            className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2"
          >
            <dt className="text-slate-500">{label}</dt>
            <dd className="whitespace-pre-line break-words text-slate-700">
              {value}
              {isHidden ? (
                <span className="ml-1.5 text-slate-400">(hidden in PDF)</span>
              ) : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

interface ContactField {
  /** The schema key, used as the React key: labels can repeat, as the tax label is user-set. */
  field: keyof SellerData;
  label: string;
  value: string;
  /** The entry has the value but does not print it in the PDF. */
  isHidden: boolean;
}

/** The entry's filled-in fields, in the order the form has them, with their labels. */
export function getContactFields(
  contact: SellerData | BuyerData,
): ContactField[] {
  const fields: (ContactField | null)[] = [
    { field: "name", label: "Name", value: contact.name, isHidden: false },
    {
      field: "address",
      label: "Address",
      value: contact.address,
      isHidden: false,
    },
    optionalField({
      field: "vatNo",
      label: contact.vatNoLabelText,
      value: contact.vatNo,
      isVisible: contact.vatNoFieldIsVisible,
    }),
    optionalField({
      field: "email",
      label: contact.emailLabelText?.trim() || "Email",
      value: contact.email,
      isVisible: contact.emailFieldIsVisible,
    }),
    "accountNumber" in contact
      ? optionalField({
          field: "accountNumber",
          label: contact.accountNumberLabelText?.trim() || "Account Number",
          value: contact.accountNumber,
          isVisible: contact.accountNumberFieldIsVisible,
        })
      : null,
    "swiftBic" in contact
      ? optionalField({
          field: "swiftBic",
          label: contact.swiftBicLabelText?.trim() || "SWIFT/BIC",
          value: contact.swiftBic,
          isVisible: contact.swiftBicFieldIsVisible,
        })
      : null,
    optionalField({
      field: "notes",
      label: "Notes",
      value: contact.notes,
      isVisible: contact.notesFieldIsVisible,
    }),
  ];

  return fields.filter((field) => {
    return field !== null;
  });
}

interface OptionalFieldOptions {
  field: ContactField["field"];
  label: string;
  /** Left out of the list when empty. */
  value: string | undefined;
  /** The entry's `…FieldIsVisible` flag for this field. */
  isVisible: boolean;
}

function optionalField({
  field,
  label,
  value,
  isVisible,
}: OptionalFieldOptions): ContactField | null {
  return value ? { field, label, value, isHidden: !isVisible } : null;
}
