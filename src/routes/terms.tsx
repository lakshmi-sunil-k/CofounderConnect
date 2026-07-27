import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, Section } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Cofounder Connect" },
      {
        name: "description",
        content: "The rules for using Cofounder Connect, and what you can expect from us.",
      },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of Service" updated="25 July 2026">
      <p className="text-lg">
        These terms cover your use of Cofounder Connect. By creating an account you agree to them.
      </p>

      <Section heading="Who can use the service">
        <p>
          You must be at least 16 years old and able to enter into a binding agreement. One account
          per person. Your account is yours — don't share your credentials.
        </p>
      </Section>

      <Section heading="What you post">
        <p>
          You own what you write. You grant us permission to display it to other founders on the
          platform so the service can function. Don't post anything you don't have the right to
          post, and don't misrepresent your identity, experience, or affiliations.
        </p>
      </Section>

      <Section heading="Acceptable use">
        <p>Don't use Cofounder Connect to:</p>
        <ul className="ml-5 list-disc space-y-1.5">
          <li>harass, threaten, or abuse other people</li>
          <li>impersonate someone else or a company you don't represent</li>
          <li>send unsolicited advertising, recruiting spam, or investment solicitations</li>
          <li>scrape profiles or automate access without our written permission</li>
          <li>attempt to bypass access controls or probe the service for vulnerabilities</li>
        </ul>
        <p>
          Any account can be reported from its profile page. We may suspend or remove accounts that
          break these rules.
        </p>
      </Section>

      <Section heading="Matching is a signal, not advice">
        <p>
          Compatibility scores are computed from the information founders provide about themselves.
          They are a starting point for a conversation, not a professional recommendation, a
          background check, or a guarantee of anything. Do your own diligence before entering a
          business relationship — including reference checks and legal advice on any agreement.
        </p>
      </Section>

      <Section heading="Paid plans">
        <p>
          Paid plans are billed monthly in advance and renew until cancelled. You can cancel at any
          time and keep access until the end of the period you've paid for. We don't pro-rate
          partial months.
        </p>
      </Section>

      <Section heading="Availability and liability">
        <p>
          We work to keep the service available but don't guarantee uninterrupted access. To the
          extent permitted by law, we are not liable for indirect or consequential losses arising
          from your use of the service, including business decisions made after meeting someone
          here.
        </p>
      </Section>

      <Section heading="Ending your account">
        <p>
          You can stop using the service at any time and request deletion of your account. We may
          terminate accounts that violate these terms or create risk for other users.
        </p>
      </Section>

      <Section heading="Changes">
        <p>
          We may update these terms. If a change materially affects your rights we'll give notice
          before it takes effect. Continued use after that means you accept the updated terms.
        </p>
      </Section>
    </LegalPage>
  );
}
