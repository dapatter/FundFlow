import { LegalPage } from './legal-page';

const BulletList = ({ children }: { children: string[] }) => (
  <ul className="list-disc space-y-2 pl-6">
    {children.map((item) => <li key={item}>{item}</li>)}
  </ul>
);

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated="25 April 2020"
      intro={
        <>
          <p>Spartan Capital Management Pty Ltd (“we”, “our” or “us”) is committed to the protection of personal privacy within the scope of applicable law. This Privacy Policy covers our treatment of personal information that we collect, use and disclose.</p>
          <p>We may update this Privacy Policy from time to time. The most current version will be located on our website.</p>
          <p>By providing any personal information to us, you consent to us collecting, using and disclosing your personal information in accordance with this Privacy Policy.</p>
        </>
      }
      sections={[
        {
          title: 'Types of personal information collected',
          content: (
            <>
              <p>The types of personal information that we collect and hold will vary depending on your dealings with us. This information may include any or all of the following:</p>
              <BulletList>{[
                'name, address(es), telephone number(s);',
                'electronic address(es);',
                'payment information (such as credit card or bank details);',
                'other personal information required to provide our services; and',
                'transaction details relating to your use of our services.',
              ]}</BulletList>
              <p>We will not collect sensitive information from you or any third party.</p>
              <p>From time to time, you may provide us, and we may collect from you, personal information of a third party. Where you provide the personal information of a third party, it is your responsibility to ensure that those persons are aware of this Privacy Policy, understand it and agree to accept it.</p>
              <p>You do not have to provide us with any personal information, however if you do not do so we may not be able to provide you our services.</p>
            </>
          ),
        },
        {
          title: 'How we collect personal information',
          content: (
            <>
              <p>Generally, we collect personal information directly from you, such as:</p>
              <BulletList>{[
                'when you submit information through our website;',
                'in person;',
                'in the course of us providing you with our services; or',
                'when you have other dealings with us.',
              ]}</BulletList>
            </>
          ),
        },
        {
          title: 'Why we collect, use and disclose personal information',
          content: (
            <>
              <p>We will use the personal information we collect for the purpose disclosed at the time of collection, or otherwise as set out in this Privacy Policy. We will not use your personal information for any other purpose without first seeking your consent, or where authorised or required by law.</p>
              <p>We will collect personal information for the following purposes:</p>
              <BulletList>{[
                'to establish and maintain your relationship with us;',
                'to provide the services you have requested from us; or',
                'to answer any inquiry you make.',
              ]}</BulletList>
              <p>We may also disclose your personal information to third parties who work with us to provide, promote or improve the services you have requested or are interested in, including third party consultants and professional advisers.</p>
            </>
          ),
        },
        {
          title: 'Direct marketing',
          content: (
            <>
              <p>We will also use and disclose your personal information to send direct marketing to you from us.</p>
              <p>The direct marketing may relate to:</p>
              <BulletList>{[
                'our services;',
                'the services of other parties;',
                'new developments we believe may be of interest to you.',
              ]}</BulletList>
              <p>You may opt out of receiving this direct marketing through the unsubscribe function that will be made available to you with each direct marketing communication.</p>
            </>
          ),
        },
        {
          title: 'How we store and protect personal information',
          content: (
            <>
              <p>We store personal information in a combination of computer storage facilities, paper files and other records. In so doing, we have taken numerous steps to protect your personal information from misuse, interference and loss, and unauthorised access, modification or disclosure.</p>
              <p>Additionally, we take reasonable steps to destroy personal information or permanently remove identifying details when we no longer need it.</p>
              <p>The internet is not a secure method of transmitting information. Accordingly, other than where we use secure socket layer technology (SSL) to ensure information is securely transmitted and processed, we cannot and do not accept responsibility for the security of information you send to or receive from us over the internet, or for any unauthorised access or use of that information.</p>
            </>
          ),
        },
        {
          title: 'Do we send personal information overseas?',
          content: <p>We do not disclose any of your personal information for the purposes described above to organisations located in other countries.</p>,
        },
        {
          title: 'How you can access your personal information',
          content: (
            <>
              <p>We will take reasonable steps to make sure that the personal information we collect, use or disclose is accurate, complete and up to date. If your personal details change, such as your address or phone number, please contact our Privacy Officer at the address detailed below.</p>
              <p>At your request, we will provide you with a copy of any personal information which we hold about you, unless an exception under the Privacy Act 1988 applies.</p>
              <p>We will promptly acknowledge and investigate any complaint about the way we manage personal information.</p>
            </>
          ),
        },
        {
          title: 'Cookies',
          content: (
            <>
              <p>Our website uses cookies to track user traffic patterns and to better serve you when you revisit the website. A cookie is a small data file that a website may write to your hard drive when you visit it. A cookie file can contain information, such as a user ID, which the website uses to track the pages you have visited. You can refuse all cookies by turning them off in your browser. However, full functionality for our website requires the use of cookies.</p>
              <p>Information is also generated whenever a page is accessed on our website that records information such as the time, date and specific page. We collect such information for statistical and maintenance purposes that enable us to continually evaluate our website performance.</p>
            </>
          ),
        },
        {
          title: 'How to contact us or make a complaint',
          content: (
            <>
              <p>If you have any questions about this Privacy Policy, if you wish to update information we hold about you or if you wish to make a complaint about our collection, use or disclosure of your personal information under this Privacy Policy, please contact:</p>
              <address className="not-italic text-foreground">
                The Privacy Officer<br />
                Level 26, 1 Bligh Street<br />
                Sydney, NSW 2000<br />
                Australia
              </address>
              <p>We will take reasonable steps to remedy any issues resulting from our failure to comply with our privacy obligations.</p>
            </>
          ),
        },
      ]}
    />
  );
}