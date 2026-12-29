import { Plus, AlertCircleIcon } from "lucide-react";
import { useId, type Dispatch, type SetStateAction } from "react";
import type { UseFormSetValue } from "react-hook-form";
import { toast } from "sonner";

import { ContactsBackupMenu } from "@/app/(main)/(app)/components/invoice-form/sections/components/contacts-backup-menu";
import { SellerDialog } from "@/app/(main)/(app)/components/invoice-form/sections/components/seller/seller-dialog";
import type { PartyDialog } from "@/app/(main)/(app)/components/invoice-form/sections/hooks/party-config";
import { usePartyActions } from "@/app/(main)/(app)/components/invoice-form/sections/hooks/use-party-actions";
import { useSavedParties } from "@/app/(main)/(app)/components/invoice-form/sections/hooks/use-saved-parties";
import { INVOICE_PDF_TRANSLATIONS } from "@/app/(main)/(app)/pdf-i18n-translations/pdf-translations";
import { type InvoiceData, type SellerData } from "@/app/schema";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SelectNative } from "@/components/ui/select-native";
import { CustomTooltip } from "@/components/ui/tooltip";
import { useIsLocalStorageAvailable } from "@/lib/use-is-local-storage-available";
import { cn } from "@/lib/utils";

interface SellerManagementProps {
  setValue: UseFormSetValue<InvoiceData>;
  invoiceData: InvoiceData;
  selectedSellerId: string;
  setSelectedSellerId: Dispatch<SetStateAction<string>>;
  /** Which of the seller dialogs is open. The section holds it, as its card opens two of them. */
  openDialog: PartyDialog | null;
  setOpenDialog: (dialog: PartyDialog | null) => void;
  formValues?: Partial<SellerData>;
  isMobile: boolean;
}

/**
 * SellerManagement Component
 *
 * Manages seller data for invoices including:
 * - Loading and displaying saved sellers from localStorage
 * - Creating new sellers via a dialog form
 * - Editing existing seller details
 * - Deleting sellers with confirmation
 * - Auto-populating invoice form fields when a seller is selected
 *
 * When a seller is selected from the dropdown, their details are populated into the
 * invoice form and the form fields become read-only. Users must use Edit on
 * the seller's card to modify saved seller information.
 *
 * @param setValue - React Hook Form setter to update invoice form values
 * @param invoiceData - Current invoice data including seller information
 * @param selectedSellerId - ID of the currently selected seller
 * @param setSelectedSellerId - Callback to update the selected seller ID
 * @param formValues - Current seller form values (optional)
 */
export function SellerManagement({
  setValue,
  invoiceData,
  selectedSellerId,
  setSelectedSellerId,
  openDialog,
  setOpenDialog,
  formValues,
  isMobile,
}: SellerManagementProps) {
  const sellerSelectId = useId();

  const isLocalStorageAvailable = useIsLocalStorageAvailable();

  const { savedParties: savedSellers, saveParties } = useSavedParties({
    party: "seller",
    invoicePartyId: invoiceData?.seller?.id,
    setSelectedId: setSelectedSellerId,
  });

  const { addParty, editParty, deleteSelectedParty, selectParty } =
    usePartyActions({
      party: "seller",
      savedParties: savedSellers,
      saveParties,
      selectedId: selectedSellerId,
      setSelectedId: setSelectedSellerId,
      applyToInvoice: (seller) => {
        setValue("seller", seller);
      },
      isMobile,
    });

  const activeSeller = savedSellers.find((seller) => {
    return seller.id === selectedSellerId;
  });

  // The saved seller being edited in the dialog; `null` while adding a new one
  const editingSeller = openDialog === "edit" ? (activeSeller ?? null) : null;

  const hasSellers = savedSellers.length > 0;

  return (
    <>
      <div
        className={cn(
          // ph-no-capture: keeps saved contact names out of PostHog autocapture
          "ph-no-capture flex w-full flex-col gap-2",
          hasSellers
            ? "rounded-md border p-4 shadow shadow-slate-400/10"
            : "mt-3",
        )}
      >
        {hasSellers ? (
          <div className="w-full space-y-1">
            <div className="flex items-center gap-1">
              <Label htmlFor={sellerSelectId} className="">
                Select Seller
              </Label>
            </div>
            <SelectNative
              id={sellerSelectId}
              className={cn(
                "block h-8 w-full text-[12px]",
                !selectedSellerId && "italic text-gray-700",
              )}
              onChange={(event) => {
                selectParty(event.target.value);
              }}
              value={selectedSellerId}
              title={activeSeller?.name}
            >
              <option value="">No seller selected (default)</option>
              {savedSellers.map((seller) => {
                return (
                  <option key={seller.id} value={seller.id}>
                    {seller.name}
                  </option>
                );
              })}
            </SelectNative>
          </div>
        ) : null}

        <div className="flex gap-2">
          <CustomTooltip
            side="bottom"
            className={cn(!isLocalStorageAvailable && "bg-red-50")}
            trigger={
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  if (isLocalStorageAvailable) {
                    // dismiss any existing toast for better UX
                    toast.dismiss();

                    // open seller dialog
                    setOpenDialog("new");
                  } else {
                    toast.error("Unable to add seller", {
                      id: "unable-to-add-seller-error-toast",
                      closeButton: true,
                      description: (
                        <>
                          <p className="text-pretty text-xs leading-relaxed text-red-700">
                            Local storage is not available in your browser.
                            Please enable it or try another browser.
                          </p>
                        </>
                      ),
                      position: isMobile ? "top-center" : "bottom-right",
                    });
                  }
                }}
                aria-disabled={!isLocalStorageAvailable} // better UX than 'disabled'
                className="flex-1"
              >
                New Seller
                <Plus className="ml-1 size-3" />
              </Button>
            }
            content={
              isLocalStorageAvailable ? (
                <div className="flex items-center gap-3 p-2">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Save Sellers for Quick Access
                    </p>
                    <p className="text-pretty text-xs leading-relaxed text-slate-700">
                      Store multiple sellers to easily reuse their information
                      in future invoices. All data is saved locally in your
                      browser.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-red-50 p-3">
                  <AlertCircleIcon className="h-5 w-5 flex-shrink-0 fill-red-600 text-white" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-red-800">
                      Storage Not Available
                    </p>
                    <p className="text-pretty text-xs leading-relaxed text-red-700">
                      Local storage is not available in your browser. Please
                      enable it or try another browser to save seller
                      information.
                    </p>
                  </div>
                </div>
              )
            }
          />
          <ContactsBackupMenu isMobile={isMobile} />
        </div>
      </div>

      <SellerDialog
        // remount for another seller to edit, and after a language change, so a new
        // seller starts with that language's tax label (the form only reads its defaults once)
        key={`${editingSeller?.id ?? "new"}-${invoiceData.language}`}
        isOpen={openDialog === "new" || editingSeller !== null}
        onClose={() => {
          setOpenDialog(null);
        }}
        handleSellerAdd={(newSeller, { shouldApplyNewSellerToInvoice }) => {
          addParty({
            partyData: newSeller,
            shouldApplyToInvoice: shouldApplyNewSellerToInvoice,
          });
        }}
        handleSellerEdit={(editedSeller) => {
          editParty(editedSeller);
        }}
        initialData={editingSeller}
        isEditMode={editingSeller !== null}
        formValues={formValues}
        defaultVatNoLabelText={
          INVOICE_PDF_TRANSLATIONS[invoiceData.language].seller.vatNo
        }
        language={invoiceData.language}
        template={invoiceData.template}
      />

      {/* Delete alert seller dialog */}
      <AlertDialog
        open={openDialog === "delete"}
        onOpenChange={(isOpen) => {
          setOpenDialog(isOpen ? "delete" : null);
        }}
      >
        {/* rendered in a portal, outside the ph-no-capture picker above */}
        <AlertDialogContent className="ph-no-capture">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Seller</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-bold">
                &quot;{activeSeller?.name}&quot;
              </span>{" "}
              seller? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteSelectedParty()) {
                  setOpenDialog(null);
                }
              }}
              className="bg-red-500 text-red-50 hover:bg-red-500/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
