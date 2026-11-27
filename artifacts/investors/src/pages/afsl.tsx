import { LegalPage } from './legal-page';

export default function Afsl() {
  return (
    <LegalPage
      title="Australian Financial Services Licence"
      intro={
        <p>
          “Spartan” refers to Spartan Capital Management Pty Ltd (“SC”) (ABN: 43 626 331 217)
          (Australian Financial Services Licence No: 514394), August 2019, of Level 26,
          1 Bligh Street, Sydney NSW 2000, Australia.
        </p>
      }
      sections={[
        {
          title: 'Corporate Advisory Disclaimer',
          content: (
            <p>
              Corporate advisory services provided by certain employees of Spartan Capital
              have liability limited by a Scheme approved under Professional Standards
              Legislation.
            </p>
          ),
        },
        {
          title: 'Email Disclaimer',
          content: (
            <>
              <p>
                “Spartan” refers to Spartan Capital Management Pty Ltd (“SP”) (ABN: 43 626
                331 217) (Australian Financial Services Licence No: 514394). Because this
                document has been prepared without consideration of any specific client’s
                investment objectives, financial situation or needs, a Spartan Capital
                investment adviser should be consulted before any investment decision is
                made.
              </p>
              <p>
                While this document is based on information from sources which are considered
                reliable, Spartan, its directors, employees and consultants do not represent,
                warrant or guarantee, expressly or impliedly, that the information contained
                in this document is complete or accurate. Spartan does not accept any
                responsibility to inform you of any matter that subsequently comes to its
                notice which may affect any of the information contained in this document.
              </p>
              <p>
                This document is a private communication to clients and is not intended for
                public circulation or for the use of any third party without the prior
                approval of Spartan.
              </p>
              <p>
                <strong className="font-medium text-foreground">Disclosure of Interest:</strong>{' '}
                Spartan receives commission from dealing in securities and its authorised
                representatives, or introducers of business, may directly share in this
                commission. Spartan and its associates may hold shares in the companies
                recommended.
              </p>
            </>
          ),
        },
        {
          title: 'Investment Information Disclaimer',
          content: (
            <p>
              The information contained herein is communicated by Spartan Capital Management
              Pty Ltd. Information regarding past performance is not an indication of future
              performance. It has not been audited or verified by a third party and should not
              be seen as an indication of future returns. Nothing herein is intended to
              constitute an offer to buy or sell investments, nor to recommend any investment
              service or transaction.
            </p>
          ),
        },
      ]}
    />
  );
}