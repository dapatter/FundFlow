import { LegalPage } from './legal-page';

export default function Terms() {
  return (
    <LegalPage
      title="Terms and Conditions"
      intro={
        <p>The terms of use of the Spartan Capital (“we”, “our” or “us”) website include these Terms and Conditions (“Terms”) and the Privacy Policy. By accessing, browsing or using this website, you acknowledge that you have read, understood and agreed to be bound by these Terms and the Privacy Policy. If you do not agree, do not use this website. We may alter these Terms from time to time by posting the altered version on this website. By continuing to use this website, you accept the Terms current at the time you access and use it.</p>
      }
      sections={[
        {
          title: 'Website content',
          content: (
            <>
              <p>Information on this website may or may not change from time to time. It is not promised or guaranteed to be correct, current or complete. This website may contain technical inaccuracies or typographical errors and may contain advice, tips and information, including in relation to general legal advice. That advice and information is of a general nature only. It should not be relied on as applying to your specific situation. You should obtain specialist advice for your particular situation.</p>
              <p>We assume no responsibility for updating this site to keep information current or to ensure the accuracy or completeness of any posted information. You should confirm the accuracy and completeness of all posted information before making any decision based on information on this website.</p>
            </>
          ),
        },
        {
          title: 'Intellectual property',
          content: (
            <>
              <p>Material and content displayed on or comprised by this website, including all editorial materials, information, text, graphics, logos, button icons and images, is our property and is subject to copyright owned by us or our suppliers. That material and content is protected by the Copyright Act 1968 (Cth) and other international copyright laws. Brands, names, images and logos displayed on the website may be the subject of registered trade marks and protected by the Trade Marks Act 1995 (Cth) and other international trade mark laws.</p>
              <p>You may access, display, download and print portions of the website only for personal use without a commercial purpose and subject to these Terms. This permission is subject to you not modifying or republishing the content displayed on this website, keeping intact all copyright, trade mark and other proprietary notices, and any additional restrictions or express exceptions displayed on the website. Any other use of material on this website, including reproduction, modification, distribution, transmission, republication or display, is strictly prohibited.</p>
            </>
          ),
        },
        {
          title: 'Third-party websites',
          content: <p>This website may contain links or references to third party websites or display material sourced from a third party. Unless otherwise indicated, we are not responsible for and do not endorse or approve any such third party websites or their content. We do not provide any warranty, represent their accuracy or take responsibility for third party websites and their content.</p>,
        },
        {
          title: 'Viruses',
          content: <p>You are responsible for protecting your computer from malicious or destructive content and programs such as viruses, worms and Trojans, and for protecting your information as you deem appropriate.</p>,
        },
        {
          title: 'Links to this website',
          content: <p>You may not create a link to any page of this website without our prior written consent.</p>,
        },
        {
          title: 'Use of this website',
          content: (
            <>
              <p>You agree to comply with all domestic and international laws applicable to your use of this website. Without limitation, you agree not to use any device, software or routine to interfere or attempt to interfere with the proper working of this website, including by uploading or transmitting any viruses, worms, Trojans or other potentially destructive programs designed to interfere with, interrupt or disrupt the normal operating procedures of this website or any computer.</p>
              <p>You must not post on this website any material that is abusive, defamatory, obscene, contrary to law or to the rights of any party. We may block or delete material you post that we decide contravenes those requirements. You must not impersonate or misappropriate the identity of another person. Use of this website in contravention of these Terms may result in you being banned from the website and being liable to us for breach of contract and/or infringing applicable law.</p>
            </>
          ),
        },
        {
          title: 'No warranties and limitation of liability',
          content: (
            <>
              <p>To the extent permitted by law, we exclude completely all liability to any party for any direct, indirect, incidental, special, exemplary or consequential damages of any type related to or arising from this website and any use of this website.</p>
              <p>To the extent that the above exclusion of liability is unenforceable, invalid or ineffective for any reason, it will be severed from these Terms and our maximum aggregate liability to you for all losses, damages and other amounts referred to in the above exclusions of liability, under any cause of action referred to in the above exclusion of liability, is limited to AUD$100.00.</p>
              <p>Where the law implies a warranty into these Terms which may not lawfully be excluded, we limit our liability for breach of such a warranty to either supplying the services or goods to you again or paying for the supply of such goods and services to you. You use this website at your sole risk.</p>
              <p>You agree to indemnify, defend and hold us harmless from and against all losses, expenses, claims, proceedings and damages due to or arising out of any violation of these Terms.</p>
            </>
          ),
        },
        {
          title: 'Log files and cookies',
          content: <p>We use IP addresses to analyse trends, administer the site, track users’ movement and gather broad demographic information for aggregate use. This website also uses cookies to enable us to retrieve user details for each visit and to enable the functionality and ease of use of the website.</p>,
        },
        {
          title: 'Law and jurisdiction',
          content: <p>These Terms are governed by the law of New South Wales, Australia. The parties submit to the non-exclusive jurisdiction of the courts of New South Wales and its appellate courts. If any of the terms are deemed invalid or unenforceable for any reason, the invalid or unenforceable provision will be severed from these Terms and the remaining terms will continue to apply.</p>,
        },
      ]}
    />
  );
}