import { LEGAL, type LegalKey } from "@/lib/legal";

/* Privacy Policy, Terms of Service and the rug cleaning waiver. Only sent on their own addresses. */
export default function Legal({ page }: { page: LegalKey }) {
  const { title, date, html } = LEGAL[page];
  return (
    <section className="page" data-page={page}>
      <div className="wrap lgl">
        <div className="eyebrow">Tribal Rugs Gallery</div>
        <h1>{title}</h1>
        {date && <p className="lgld">{date}</p>}
        {page === "waiver" && (
          <>
            <p>View the form below, or download it to print, fill out, and sign.</p>
            <p>
              <a className="hartb" href="/documents/rug-cleaning-waiver.pdf" target="_blank" rel="noopener">
                Download the Form (PDF)
              </a>
            </p>
            <a className="lglf" href="/documents/rug-cleaning-waiver.pdf" target="_blank" rel="noopener">
              <img
                src="/documents/rug-cleaning-waiver.webp"
                width="1275"
                height="1650"
                alt="Rug Cleaning Authorization and Liability Waiver form with fields for the customer, the rug, the inspection, and signatures"
              />
            </a>
          </>
        )}
        <div className="lglt" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </section>
  );
}
