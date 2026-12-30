import { memo, useState } from "react";
import { type Control, type UseFormSetValue } from "react-hook-form";

import { CollapsiblePartyDetails } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapsible-party-details";
import { SavedPartyCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/party-card";
import { PartyFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/party-fields";
import { PdfLabelMenu } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import { SellerManagement } from "@/app/(main)/(app)/components/invoice-form/sections/components/seller/seller-management";
import type { PartyDialog } from "@/app/(main)/(app)/components/invoice-form/sections/hooks/party-config";
import { type InvoiceData, type SellerData } from "@/app/schema";
import { AccordionContent } from "@/components/ui/accordion";

interface SellerInformationProps {
  control: Control<InvoiceData>;
  setValue: UseFormSetValue<InvoiceData>;
  invoiceData: InvoiceData;
  isMobile: boolean;
}

export const SellerInformation = memo(function SellerInformation({
  control,
  setValue,
  invoiceData,
  isMobile,
}: SellerInformationProps) {
  const [selectedSellerId, setSelectedSellerId] = useState("");
  const [openDialog, setOpenDialog] = useState<PartyDialog | null>(null);
  const isSellerSelected = !!selectedSellerId;

  const currentFormValues = {
    name: invoiceData.seller.name,
    address: invoiceData.seller.address,
    vatNo: invoiceData.seller.vatNo,
    vatNoLabelText: invoiceData.seller.vatNoLabelText,
    email: invoiceData.seller.email,
    emailFieldIsVisible: invoiceData.seller.emailFieldIsVisible,
    accountNumber: invoiceData.seller.accountNumber,
    swiftBic: invoiceData.seller.swiftBic,
    vatNoFieldIsVisible: invoiceData.seller.vatNoFieldIsVisible,
    accountNumberFieldIsVisible: invoiceData.seller.accountNumberFieldIsVisible,
    swiftBicFieldIsVisible: invoiceData.seller.swiftBicFieldIsVisible,
    accountNumberLabelText: invoiceData.seller.accountNumberLabelText,
    swiftBicLabelText: invoiceData.seller.swiftBicLabelText,
    notes: invoiceData.seller.notes,
    notesFieldIsVisible: invoiceData.seller.notesFieldIsVisible,
  } satisfies Partial<SellerData>;

  return (
    <div>
      <div className="relative flex items-end justify-end gap-2">
        <SellerManagement
          setValue={setValue}
          invoiceData={invoiceData}
          selectedSellerId={selectedSellerId}
          setSelectedSellerId={setSelectedSellerId}
          openDialog={openDialog}
          setOpenDialog={setOpenDialog}
          formValues={currentFormValues}
          isMobile={isMobile}
        />
      </div>
      <AccordionContent className="">
        {/* the heading the PDF prints above these details; the Stripe template
            prints the seller without one */}
        {invoiceData.template === "default" ? (
          <div className="mt-5 flex items-center gap-1.5 text-xs text-slate-500">
            <span>Heading in the PDF</span>
            <PdfLabelMenu control={control} target="seller" />
          </div>
        ) : null}
        {isSellerSelected ? (
          <div className="mt-5">
            <SavedPartyCard
              control={control}
              party="seller"
              onEdit={() => {
                setOpenDialog("edit");
              }}
              onDelete={() => {
                setOpenDialog("delete");
              }}
            />
          </div>
        ) : (
          <div className="mt-5">
            <CollapsiblePartyDetails control={control} party="seller">
              <PartyFields
                party="seller"
                placement="invoice"
                control={control}
                names={{
                  name: "seller.name",
                  address: "seller.address",
                  vatNoLabelText: "seller.vatNoLabelText",
                  vatNo: "seller.vatNo",
                  vatNoFieldIsVisible: "seller.vatNoFieldIsVisible",
                  email: "seller.email",
                  emailFieldIsVisible: "seller.emailFieldIsVisible",
                  emailLabelText: "seller.emailLabelText",
                  bank: {
                    accountNumber: "seller.accountNumber",
                    accountNumberFieldIsVisible:
                      "seller.accountNumberFieldIsVisible",
                    swiftBic: "seller.swiftBic",
                    swiftBicFieldIsVisible: "seller.swiftBicFieldIsVisible",
                    accountNumberLabelText: "seller.accountNumberLabelText",
                    swiftBicLabelText: "seller.swiftBicLabelText",
                  },
                  notes: "seller.notes",
                  notesFieldIsVisible: "seller.notesFieldIsVisible",
                }}
                language={invoiceData.language}
                template={invoiceData.template}
              />
            </CollapsiblePartyDetails>
          </div>
        )}
      </AccordionContent>
    </div>
  );
});
