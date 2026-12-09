import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Lock, ArrowRight, CheckCircle2, AlertTriangle, Shield, Mail } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('recover-hacked-account')

export default function RecoverHackedAccountPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <Lock className="h-3.5 w-3.5" /> Account Security
      </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Hacked AdSense Account: How to Recover & Secure It
      </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            A hijacked AdSense account is a publisher emergency. Attackers typically change the payment method within minutes, redirecting your earnings to their own bank or wallet. This guide walks through the exact recovery process, what to do about stolen funds, and how to lock your account down against future attacks.
      </p>
    </div>

        <AuthorBox slug="recover-hacked-account" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">First 60 Minutes: Emergency Response</h2>
            <p>
              If you suspect your AdSense or Google account has been compromised, every minute counts. Attackers often change payment details, publish malicious content via your linked sites, and burn through your AdSense balance to launder the funds.
           </p>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Secure your Google account immediately</strong> Go to myaccount.google.com/security and run the Security Checkup. Change your password, enable 2-Step Verification, and review recent device sign-ins</li>
              <li><strong>Revoke all third-party app access</strong> Under Security → Third-party apps, remove anything you do not recognize. Attackers often grant themselves access via OAuth apps</li>
              <li><strong>Change the recovery email and phone</strong> Attackers typically change these first to lock you out. Update them back to your real contact info</li>
              <li><strong>Check your AdSense payment method</strong> If it has been changed, screenshot the change and contact AdSense support immediately via the in-product help form</li>
              <li><strong>Audit your linked websites</strong> If you have multiple sites under one AdSense account, check each one for malicious content injections</li>
           </ol>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Contacting AdSense Support</h2>
            <p>
              There is no phone number for AdSense support — all communication happens through the in-product help system. From the AdSense dashboard, click the help icon ( ? ) and select "Contact us" at the bottom of the help panel.
           </p>
            <p>
              When submitting, include: your publisher ID, the email address tied to the account, the approximate time of unauthorized access, the change(s) made by the attacker, and what you have already done to secure your Google account. Screenshots are extremely helpful — attach them.
           </p>
            <p>
              Response times vary but expect 3–7 business days for initial reply. Mark the urgency in your subject line. If you receive no response within a week, follow up via the same form.
           </p>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Can You Recover Stolen Earnings?</h2>
            <p>
              In most cases, no. Once funds are transferred to an attacker's payment method, AdSense cannot reverse the transaction — the funds have left Google's payment infrastructure. However, there are exceptions:
           </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'If you report the change before the payment is issued, AdSense support may be able to stop it — another reason to act fast',
                'Keep every notification email and screenshot — support needs them to investigate',
                'If the attacker used a payment method traceable to them, law enforcement can pursue recovery (but this requires a police report)',
                'Report the theft to your bank and local police if money reached an account the attacker controls',
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{p}</span>
               </li>
              ))}
           </ul>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">How AdSense Accounts Get Hacked</h2>
            <p>Understanding the attack vectors helps you prevent the next one</p>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                { vector: 'Reused passwords', detail: 'Your Google password matches a password leaked from another breach. Attackers try known email + password pairs against major services.' },
                { vector: 'Phishing emails', detail: 'A fake "AdSense policy violation" email links to a credential-harvesting page. Always check the sender and URL before logging in.' },
                { vector: 'Malicious browser extensions', detail: 'Free extensions with hidden code read your session cookies. Audit your installed extensions quarterly.' },
                { vector: 'Public Wi-Fi session hijacking', detail: 'Logging into AdSense on unencrypted public networks lets attackers on the same network steal session tokens.' },
                { vector: 'Compromised recovery email', detail: 'If your recovery email is breached first, attackers reset your Google password using the "forgot password" flow.' },
                { vector: 'CMS admin access', detail: 'A hacked WordPress admin gives attackers your ad code, which can be exploited for click fraud or worse.' },
              ].map((v, i) => (
                <li key={i} className="p-4 rounded-lg border border-border/60 bg-card">
                  <strong className="text-foreground text-sm">{v.vector}</strong>
                  <p className="text-xs text-muted-foreground mt-1">{v.detail}</p>
               </li>
              ))}
           </ul>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Lock Down Your Account: 7-Step Hardening</h2>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Enable 2-Step Verification with a hardware security key</strong> YubiKey or Titan Key. SMS-based 2FA is better than nothing but vulnerable to SIM swap attacks</li>
              <li><strong>Use a unique, randomly generated password</strong> Stored in a password manager like Bitwarden or 1Password. Never reuse your Google password anywhere</li>
              <li><strong>Add Advanced Protection Program</strong> Free for individuals. Mandates hardware keys and restricts third-party app access. Available at myaccount.google.com/advancedprotection</li>
              <li><strong>Audit recovery options</strong> Make sure your recovery email and phone are accounts only you can access</li>
              <li><strong>Set up login alerts</strong> Google will email you for new device sign-ins. Enable these and treat any unexpected alert as a red flag</li>
              <li><strong>Lock your CMS admin</strong> Use Wordfence or Sucuri on WordPress. Enable 2FA on your CMS admin login</li>
              <li><strong>Use a dedicated email for AdSense</strong> Don't tie AdSense to your primary personal email. A separate email limits exposure if either is compromised</li>
           </ol>
         </section>

          <ArticleSection title="Warning Signs Your Account May Be Compromised">
            <ArticleList>
              <li>An email saying your payment method, payee name, or address changed when you didn’t change it.</li>
              <li>New users you don’t recognise under Account, then Access and authorization.</li>
              <li>Sites in your Sites list that aren’t yours, or ad code appearing on sites you don’t own.</li>
              <li>Google sign-in alerts from unfamiliar devices or locations.</li>
            </ArticleList>
            <p>Treat any of these as an emergency, even if earnings look normal.</p>
          </ArticleSection>

          <ArticleSection title="After You Regain Access: Check These Settings">
            <ArticleList ordered>
              <li><strong className="text-foreground">Users and permissions.</strong> Remove anyone you didn’t invite and check each remaining user’s access level.</li>
              <li><strong className="text-foreground">Payment methods and payee details.</strong> Make sure only your own bank account is listed.</li>
              <li><strong className="text-foreground">Sites and ads.txt.</strong> Remove unknown sites, and confirm your ads.txt files still contain only your publisher ID.</li>
              <li><strong className="text-foreground">Ad settings.</strong> Look for blocking or ad-serving changes you didn’t make.</li>
              <li><strong className="text-foreground">Your website.</strong> Change CMS and hosting passwords too — attackers who had your email may have reset those as well.</li>
            </ArticleList>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Other Account Emergencies</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              If your account was disabled for invalid clicks (not hacked), the recovery playbook is different. Read the dedicated guide.
           </p>
            <Link href="/blog/adsense-account-disabled-appeal-guide">
              <Button size="lg" className="gap-2 rounded-lg">
                Read the Disabled Appeal Guide <ArrowRight className="h-4 w-4" />
             </Button>
           </Link>
         </section>

       </div>
     </article>

        <Sources slug="recover-hacked-account" />
      </main>
      <RelatedPosts slug="recover-hacked-account" />
      <SiteFooter />
   </div>
  )
}
