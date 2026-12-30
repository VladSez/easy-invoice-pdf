"use client";

import { memo, useState } from "react";
import { type Control, type UseFormSetValue } from "react-hook-form";

import { BuyerManagement } from "@/app/(main)/(app)/components/invoice-form/sections/components/buyer/buyer-management";
import { CollapsiblePartyDetails } from "@/app/(main)/(app)/components/invoice-form/sections/components/collapsible-party-details";
import { SavedPartyCard } from "@/app/(main)/(app)/components/invoice-form/sections/components/party-card";
import { PartyFields } from "@/app/(main)/(app)/components/invoice-form/sections/components/party-fields";
import { PdfLabelMenu } from "@/app/(main)/(app)/components/invoice-form/sections/components/pdf-label-menu";
import type { PartyDialog } from "@/app/(main)/(app)/components/invoice-form/sections/hooks/party-config";
import { type BuyerData, type InvoiceData } from "@/app/schema";
import { AccordionContent } from "@/components/ui/accordion";

interface BuyerInformationProps {
  control: Control<InvoiceData>;
  setValue: UseFormSetValue<InvoiceData>;
  invoiceData: InvoiceData;
  isMobile: boolean;
}

export const BuyerInformation = memo(function BuyerInformation({
  control,
  setValue,
  invoiceData,
  isMobile,
}: BuyerInformationProps) {
  const [selectedBuyerId, setSelectedBuyerId] = useState("");
  const [openDialog, setOpenDialog] = useState<PartyDialog | null>(null);
  const isBuyerSelected = !!selectedBuyerId;

  const currentFormValues = {
    name: invoiceData.buyer.name,
    address: invoiceData.buyer.address,
    vatNo: invoiceData.buyer.vatNo,
    vatNoLabelText: invoiceData.buyer.vatNoLabelText,
    email: invoiceData.buyer.email,
    emailFieldIsVisible: invoiceData.buyer.emailFieldIsVisible,
    vatNoFieldIsVisible: invoiceData.buyer.vatNoFieldIsVisible,
    notes: invoiceData.buyer.notes,
    notesFieldIsVisible: invoiceData.buyer.notesFieldIsVisible,
  } satisfies Partial<BuyerData>;

  return (
    <div>
      <div className="relative flex items-end justify-end gap-2">
        <BuyerManagement
          setValue={setValue}
          invoiceData={invoiceData}
          selectedBuyerId={selectedBuyerId}
          setSelectedBuyerId={setSelectedBuyerId}
          openDialog={openDialog}
          setOpenDialog={setOpenDialog}
          formValues={currentFormValues}
          isMobile={isMobile}
        />
      </div>
      <AccordionContent className="">
        {/* the heading the PDF prints above these details */}
        <div className="mt-5 flex items-center gap-1.5 text-xs text-slate-500">
          <span>Heading in the PDF</span>
          <PdfLabelMenu control={control} target="buyer" />
        </div>
        {isBuyerSelected ? (
          <div className="mt-5">
            <SavedPartyCard
              control={control}
              party="buyer"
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
            <CollapsiblePartyDetails control={control} party="buyer">
              <PartyFields
                party="buyer"
                placement="invoice"
                control={control}
                names={{
                  name: "buyer.name",
                  address: "buyer.address",
                  vatNoLabelText: "buyer.vatNoLabelText",
                  vatNo: "buyer.vatNo",
                  vatNoFieldIsVisible: "buyer.vatNoFieldIsVisible",
                  email: "buyer.email",
                  emailFieldIsVisible: "buyer.emailFieldIsVisible",
                  emailLabelText: "buyer.emailLabelText",
                  notes: "buyer.notes",
                  notesFieldIsVisible: "buyer.notesFieldIsVisible",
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
