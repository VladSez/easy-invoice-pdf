export function ProjectLogoDescription({
  title,
  titleDecoration,
  description,
}: {
  title?: React.ReactNode;
  /** Decoration for the default title, positioned against its text. */
  titleDecoration?: React.ReactNode;
  description: React.ReactNode;
}) {
  return (
    <div className="flex flex-col -space-y-0.5">
      <a
        href="https://easyinvoicepdf.com"
        target="_blank"
        rel="noopener noreferrer"
      >
        {title || (
          <p className="relative w-fit text-balance text-xl font-bold text-slate-800 lg:text-2xl">
            EasyInvoicePDF
            {titleDecoration}
          </p>
        )}
      </a>
      {description || (
        <h2 className="text-balance text-[12px] text-slate-700 sm:text-[13px]">
          Free & Open-Source Invoice Generator
        </h2>
      )}
    </div>
  );
}
