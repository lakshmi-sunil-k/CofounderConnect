import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, Section } from "@/components/legal-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Cofounder Connect" },
      {
        name: "description",
        content:
          "How Cofounder Connect collects, uses, and protects your data, and the controls you have over it.",
      },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="25 July 2026">
      <p className="text-lg">
        This policy explains what we collect, why we collect it, and what you can do about it. It is
        written to be read, not skimmed past.
      </p>

      <Section heading="What we collect">
        <p>
          <strong className="text-foreground">Account data.</strong> Your email address and, if you
          sign in with Google, the name and avatar that provider shares with us.
        </p>
        <p>
          <strong className="text-foreground">Profile data.</strong> Everything you enter into your
          founder profile — skills, industry, stage, availability, timezone, vision, and the free
          text you write. You choose all of it, and you can edit or clear any field at any time.
        </p>
        <p>
          <strong className="text-foreground">Activity data.</strong> Connection requests, messages
          you send, and a record of whose profiles you have viewed. Profile views are shown to the
          person whose profile you viewed.
        </p>
      </Section>

      <Section heading="How we use it">
        <p>
          Your profile is the input to our compatibility engine. It compares your profile against
          other founders' profiles to produce a match score and an explanation of that score. This
          comparison runs on our servers and is not sold, licensed, or shared with advertisers.
        </p>
        <p>
          We use your email to authenticate you and to send service messages, such as connection
          requests and password resets.
        </p>
      </Section>

      <Section heading="Who can see your profile">
        <p>
          By default your profile is visible to other signed-in founders. You can make it private at
          any time from Settings, which removes it from discovery and search. People you are already
          connected to can still reach you.
        </p>
        <p>Messages are visible only to you and the person you are talking to.</p>
      </Section>

      <Section heading="Where your data lives">
        <p>
          Data is stored in Postgres via Backenly, protected by row-level security policies that are
          enforced by the database itself rather than by application code. In practice this means a
          bug in the app cannot expose another user's private messages.
        </p>
      </Section>

      <Section heading="Your rights">
        <p>
          You can access and correct your data from Settings, hide your profile from discovery, and
          request deletion of your account and its data by contacting us. Deleting your account
          removes your profile, connections, and messages.
        </p>
      </Section>

      <Section heading="Cookies and local storage">
        <p>
          We store your authentication session in your browser's local storage so you stay signed
          in. We do not use advertising or third-party tracking cookies.
        </p>
      </Section>

      <Section heading="Contact">
        <p>
          Questions about this policy, or a data request? Email{" "}
          <a href="mailto:privacy@cofounderconnect.example" className="text-accent hover:underline">
            privacy@cofounderconnect.example
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
