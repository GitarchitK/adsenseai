import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { User, ArrowRight, CheckCircle2, AlertTriangle, Award, FileText } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('author-bio-best-practices')

export default function AuthorBioPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <User className="h-3.5 w-3.5" /> E-E-A-T Signals
       </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Author Bio for AdSense: E-E-A-T Best Practices (2026 Guide)
       </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Google quality raters evaluate author bios as a primary E-E-A-T signal. A weak or missing bio can single-handedly sink AdSense approval. This guide explains what raters look for, how to structure bios for both humans and algorithms, and the specific mistakes that flag a site as low-quality.
       </p>
     </div>

        <AuthorBox slug="author-bio-best-practices" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">What E-E-A-T Actually Means for Author Bios</h2>
            <p>
              E-E-A-T stands for Experience, Expertise, Authoritativeness, and Trustworthiness. Google introduced the framework to formalize what its human quality raters have always evaluated: who is writing this content, why should I trust them, and what is their stake in the topic?
         </p>
            <p>
              Author bios are the most concentrated source of these signals on a single page. A bio with a real name, photo, credentials, and track record tells readers and reviewers that a real, checkable person wrote this. A missing or generic bio leaves them no way to check the source.
         </p>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 6 Elements of a Strong Author Bio</h2>
            <div className="space-y-3">
              {[
                { element: 'Real name and professional photo', why: 'First-name-only bios (e.g., "Jane D.") signal anonymity. Use your full name and a clear, recent headshot.' },
                { element: 'Specific credentials and experience', why: '"Marketing expert" is generic. "10 years running PPC campaigns for B2B SaaS companies" is verifiable and specific.' },
                { element: 'Direct connection to the article topic', why: 'A bio about your hobby of birdwatching on a tax-filing article breaks relevance. Match bios to content categories.' },
                { element: 'External verification links', why: 'LinkedIn profile, employer page, published work, or speaking history. These are corroboration signals.' },
                { element: 'Last updated date', why: 'Bio with a 2019 update suggests the author is no longer active. Refresh quarterly with new credentials.' },
                { element: 'Clear editorial accountability', why: 'A contact email or link to the editorial team shows the publisher stands behind the content.' },
              ].map((e, i) => (
                <div key={i} className="p-4 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-center gap-2 mb-1">
                    <Award className="h-4 w-4 text-muted-foreground shrink-0" />
                    <strong className="text-sm text-foreground">{e.element}</strong>
               </div>
                  <p className="text-xs text-muted-foreground pl-6 leading-relaxed">{e.why}</p>
             </div>
              ))}
         </div>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Author Bio Templates That Work</h2>
            <div className="space-y-4">
              <div className="p-5 rounded-lg border border-border/60 bg-card">
                <h3 className="font-semibold text-sm text-foreground mb-2">Finance / Investment Niche</h3>
                <p className="text-xs text-muted-foreground leading-relaxed italic">
                  "Maria Chen is a Certified Financial Planner (CFP®) with 12 years of experience advising freelance professionals on retirement planning and tax strategy. She has contributed to Investopedia, NerdWallet, and the Wall Street Journal. Maria holds a B.S. in Finance from NYU Stern and has been published in the Journal of Financial Planning. Connect with her on LinkedIn or email maria@chenfinancial.example."
             </p>
           </div>
              <div className="p-5 rounded-lg border border-border/60 bg-card">
                <h3 className="font-semibold text-sm text-foreground mb-2">Health / Wellness Niche</h3>
                <p className="text-xs text-muted-foreground leading-relaxed italic">
                  "Dr. James Patel is a board-certified sports medicine physician who has treated athletes at the high school, collegiate, and professional levels for 15 years. He is the author of two books on injury prevention and a contributing editor to Runner's World. Dr. Patel is an ACSM Fellow and lectures annually at the American College of Sports Medicine conference."
             </p>
           </div>
              <div className="p-5 rounded-lg border border-border/60 bg-card">
                <h3 className="font-semibold text-sm text-foreground mb-2">Lifestyle / Hobby Niche</h3>
                <p className="text-xs text-muted-foreground leading-relaxed italic">
                  "Sara Kim has been woodworking for 8 years and runs a small furniture studio in Portland, Oregon. She has completed over 60 builds, ranging from cutting boards to custom dining tables. Sara teaches weekend workshops and writes about tools, technique, and shop layout on her blog. Her work has been featured in Wood Magazine and Fine Woodworking."
             </p>
           </div>
         </div>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Common Bio Mistakes to Avoid</h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                'Stock photos instead of real headshots. A stock face undermines every other trust signal on the page.',
                'Generic credentials like "passionate about X." Passion is not expertise — raters want verifiable skills.',
                'Bios that contradict the content. A software engineer writing about personal finance raises immediate credibility questions.',
                'Missing contact information. No email, no LinkedIn, no About page link = unverifiable.',
                'Burying the bio 5 clicks deep. The bio must appear on or near the article itself, not just on a hidden About page.',
                'Single author bios on multi-author sites. If three writers contribute, list all three with individual bios.',
              ].map((m, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{m}</span>
             </li>
              ))}
         </ul>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Implementing Schema Markup for Authors</h2>
            <p>
              Beyond the visible bio, add structured data to make author information machine-readable. Use <code className="text-xs bg-muted px-1.5 py-0.5 rounded">Person</code> schema on each author profile page with properties for <code className="text-xs bg-muted px-1.5 py-0.5 rounded">name</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded">jobTitle</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded">worksFor</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded">sameAs</code> (for LinkedIn), and <code className="text-xs bg-muted px-1.5 py-0.5 rounded">knowsAbout</code> (for topical expertise).
         </p>
            <p>
              Then add <code className="text-xs bg-muted px-1.5 py-0.5 rounded">author</code> markup to each article linking to the author profile URL. This creates an unambiguous association between content and creator.
         </p>
       </section>

          <ArticleSection title="Build a Dedicated Author Page">
            <p>A short bio box on each article works best when it links to a fuller author page. That page should include:</p>
            <ArticleList>
              <li>A longer bio covering relevant experience, qualifications, and what the author writes about.</li>
              <li>A list or archive of the author’s articles.</li>
              <li>Links to profiles that confirm the bio, such as LinkedIn or published work elsewhere.</li>
              <li>A way to contact the author or the editorial team.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Writing Under a Pen Name">
            <p>
              A pen name is not against AdSense policy, but it makes trust harder to build. If you use one, be consistent, describe
              real experience honestly without inventing credentials, and make sure the site itself clearly identifies who
              operates it on the About page. Never create fictional “experts” with invented qualifications — that is
              misrepresentation, and it can cause far bigger problems than an anonymous byline.
            </p>
          </ArticleSection>

          <ArticleSection title="Keeping Bios Honest and Current">
            <ArticleList>
              <li>Claim only what you can back up. “Has written about personal finance since 2019” is better than an unverifiable job title.</li>
              <li>Update bios when roles or credentials change, and remove claims that are no longer true.</li>
              <li>On YMYL topics, say when an article has been reviewed by someone with relevant qualifications — and only if it has.</li>
            </ArticleList>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">E-E-A-T for Your Whole Site</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Author bios are one signal. See every AdSense requirement including legal pages, content depth, and technical setup.
         </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button size="lg" className="gap-2 rounded-lg">
                Master Requirements Checklist <ArrowRight className="h-4 w-4" />
           </Button>
         </Link>
       </section>

     </div>
   </article>

        <Sources slug="author-bio-best-practices" />
      </main>
      <RelatedPosts slug="author-bio-best-practices" />
      <SiteFooter />
 </div>
  )
}
