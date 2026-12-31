/* /privacy — Story Pros privacy policy (adapted from the reviewed draft) */

import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/empowered/LegalPage";
import { LEGAL } from "@/data/legalConfig";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Story Pros" },
      {
        name: "description",
        content: "Read how Story Pros handles family information and protects children’s privacy.",
      },
      { property: "og:title", content: "Privacy Policy | Story Pros" },
      {
        property: "og:description",
        content: "Read how Story Pros handles family information and protects children’s privacy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection heading="The short version">
        <p>
          Story Pros is made by {LEGAL.businessName}, based in Canada, for children ages 5 to 12 and
          the adults who care for them. A parent or guardian manages each account. Your child’s
          profile includes their first name or nickname, age and learning activity. To finish setup,
          you share your child’s age in years and three family answers with Empowered DLD. We
          keep this report separate from your account and your child’s profile. We never sell or
          rent your information or show ads.
        </p>
      </LegalSection>

      <LegalSection heading="What we collect">
        <p>
          From parents and guardians: your email address, display name, and password (stored in
          hashed form, meaning we cannot read it), or your Google or Apple sign-in, plus your
          subscription status. Payments are handled by our payment processor; we never see or store
          full card numbers.
        </p>
        <p>
          About your child, entered by you: a first name or nickname and an age. We recommend a
          nickname if you prefer. We do not ask for a last name, birthdate, email, photo, school, or
          precise location.
        </p>
        <p>
          During setup, you tell us your country, which diagnoses apply to your child and how
          you heard about Story Pros. This includes any details you type under “Other”. Please leave
          out names, contact details and other identifying information. You can choose “Prefer not
          to answer” for the diagnosis question. Sharing these answers is required to finish setup.
          Names are not saved with these answers; your child’s name or nickname is saved separately
          on their profile.
        </p>
        <p>
          Your Story Clues setting is saved in this browser for each child. You can change it in
          Settings or while reading.
        </p>
        <p>
          Created while your child plays: stories completed, answers to in-story questions, scores
          by skill area, time spent on activities, play streaks, and in-app rewards. This data
          exists to show you how your child's language skills are developing. That is the product.
        </p>
        <p>
          Recording a retell is optional. During the beta, Story Pros keeps audio temporarily in
          memory on your device and never uploads it or saves it to a child’s profile. In Dan and
          the Paper Cut, you can replay the story and any recorded additions through Story Check.
          Leaving the activity or reloading the page clears the temporary recordings.
        </p>
        <p>
          In Story Check, a grown-up can choose to download a copy after a Grown-Up Check. That file
          stays wherever you save it, which may include synced or backed-up folders. You can delete
          the file there. Closing Story Pros or deleting your account won’t delete it.
        </p>
        <p>
          Automatically: basic technical data needed to run the service, such as browser type and
          error reports. We do not use advertising trackers.
        </p>
      </LegalSection>

      <LegalSection heading="Visits to our site">
        <p>
          Lovable’s visitor analytics uses no cookies, stores nothing on your device, does not keep
          IP addresses and does not identify visitors. Lovable collects this data for us.{" "}
          <a href="https://lovable.dev/privacy">Lovable’s privacy policy</a> explains how it handles it.
        </p>
        <p>
          It records pages visited, where visitors came from, their country, browser, operating
          system and device type, how long they stay, how fast pages load, errors, and clicks on
          buttons and links. Detailed data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global
          Privacy Control signal. We count basic visit statistics for every visitor: pages visited,
          time on page, page speed and errors. This uses no cookies and doesn’t identify you.
        </p>
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you
          load comes from the same version of the site. It holds no information about you and
          expires within 7 days.
        </p>
      </LegalSection>

      <LegalSection heading="How we handle family answers">
        <p>
          If you choose “Share &amp; continue”, we send your child’s age in years, country,
          diagnosis selections and how you heard about Story Pros together when you finish setup. We
          check that you’re signed in. The report excludes names, birthdates, emails, account and
          child IDs, and submission times. We don’t link responses to profiles. A combination of
          answers or a written detail could still identify someone.
        </p>
        <p>
          We hold your answers in a private queue on our hosting service. Every 10 minutes, a
          scheduled task adds new responses to a private Excel workbook and removes the queued
          copies once the save succeeds. If a save fails, the answers wait for the next attempt. A
          separate random code helps prevent duplicate submissions on retry. We clear these codes
          after one to two days on the same schedule. Hosting backups may keep older copies
          temporarily.
        </p>
        <p>
          Only Empowered DLD’s designated, verified account can download the workbook through Story
          Pros. We keep responses for later review to learn which families we reach and improve our
          resources. Workbook rows have no automatic expiry. Because we don’t link responses to
          accounts, deleting your account won’t remove a workbook row. We may be unable to locate
          your specific answers. Please contact {LEGAL.contactEmail} with privacy questions or
          requests.
        </p>
      </LegalSection>

      <LegalSection heading="How we use information">
        <p>
          We use account and activity information to run the app and save your child's progress
          across devices, show progress to you, process subscriptions, respond to support requests,
          keep the service secure, and improve the learning content using aggregated patterns that
          are never used to profile individual children. We do not use your or your child's
          information for third-party advertising, and we do not sell or rent personal information
          to anyone.
        </p>
      </LegalSection>

      <LegalSection heading="Children's privacy">
        <p>
          A parent or guardian sets up the child’s profile and shares family answers to finish setup.
          Children cannot create accounts, enter contact information, chat with anyone, or
          make purchases. The parent’s creation of a child profile gives permission to store
          information needed for the app. Family answers are shared by pressing “Share &amp; continue”. For families
          in the United States, we operate consistent with COPPA. For Canadian families, we handle
          personal information in accordance with PIPEDA. Families anywhere can ask us to review,
          correct or delete the information linked to their account at any time by contacting{" "}
          {LEGAL.contactEmail}.
        </p>
      </LegalSection>

      <LegalSection heading="Who else sees data">
        <p>
          We use a small number of service providers to run Story Pros, each receiving only what is
          needed to do their job: our hosting and database provider (Lovable, built on Supabase
          infrastructure), our payment processor once subscriptions launch, and Google or Apple only
          if you choose to sign in with them. We may disclose information if required by law. If{" "}
          {LEGAL.businessName} is ever acquired or merged, your information remains protected under
          this policy and you will be notified.
        </p>
      </LegalSection>

      <LegalSection heading="Storage and security">
        <p>
          Data is stored with row-level security: each family's data is technically isolated so one
          account cannot read another's. Passwords are hashed. Some progress data is also cached on
          your own device so the app works smoothly; it stays on your device. No internet service
          can promise perfect security, but if we become aware of a breach affecting your data, we
          will notify you as required by law.
        </p>
      </LegalSection>

      <LegalSection heading="Retention and your choices">
        <p>
          We keep your account and profile data while your account is active. If you ask us to
          delete your account, we delete the data linked to it within 30 days, except minimal
          records we are legally required to keep. At any time you can review and update your
          child's profile in Settings or ask us to delete your account and all associated data by
          contacting {LEGAL.contactEmail}. Canadian users may also contact the Office of the Privacy
          Commissioner of Canada with concerns. We would appreciate the chance to resolve issues
          first.
        </p>
      </LegalSection>

      <LegalSection heading="Changes">
        <p>
          If we make material changes to this policy, we will notify you by email or in-app notice
          before they take effect.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
