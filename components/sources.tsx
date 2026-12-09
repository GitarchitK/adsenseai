import { ExternalLink } from 'lucide-react'
import { POSTS, type PostCategory } from '@/lib/posts'

// Every URL here was checked to load and to match its title. Prefer primary sources (Google, IRS, web.dev).
const SRC = {
  programPolicies: { title: 'AdSense Program policies', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/48182?hl=en' },
  eligibility: { title: 'Eligibility requirements for AdSense', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/9724?hl=en' },
  requiredContent: { title: 'Required content (privacy disclosures)', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/1348695?hl=en' },
  adPlacement: { title: 'Ad placement policies', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/1346295?hl=en' },
  invalidTraffic: { title: 'Invalid traffic', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/16737?hl=en' },
  adsTxt: { title: 'Ads.txt guide', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/7532444?hl=en' },
  publisherId: { title: 'Publisher ID', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/2923881?hl=en' },
  thresholds: { title: 'Payment thresholds', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/1709871?hl=en' },
  timelines: { title: 'Payment timelines for AdSense', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/7164703?hl=en' },
  consent: { title: 'Consent management requirements for the EEA, UK, and Switzerland', publisher: 'Google AdSense Help', url: 'https://support.google.com/adsense/answer/13554116?hl=en' },
  helpful: { title: 'Creating helpful, reliable, people-first content', publisher: 'Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content' },
  spam: { title: 'Spam policies for Google web search', publisher: 'Google Search Central', url: 'https://developers.google.com/search/docs/essentials/spam-policies' },
  essentials: { title: 'Google Search Essentials', publisher: 'Google Search Central', url: 'https://developers.google.com/search/docs/essentials' },
  aiGuidance: { title: 'Google Search’s guidance about AI-generated content', publisher: 'Google Search Central Blog', url: 'https://developers.google.com/search/blog/2023/02/google-search-and-ai-content' },
  vitals: { title: 'Web Vitals', publisher: 'web.dev', url: 'https://web.dev/articles/vitals' },
  w8ben: { title: 'About Form W-8 BEN', publisher: 'IRS', url: 'https://www.irs.gov/forms-pubs/about-form-w-8-ben' },
  newsPolicies: { title: 'Google News policies', publisher: 'Publisher Center Help', url: 'https://support.google.com/news/publisher-center/answer/6204050?hl=en' },
  ypp: { title: 'YouTube Partner Program overview and eligibility', publisher: 'YouTube Help', url: 'https://support.google.com/youtube/answer/72851?hl=en' },
} as const
type Key = keyof typeof SRC

const BY_CATEGORY: Record<PostCategory, Key[]> = {
  'Approval': ['eligibility', 'programPolicies', 'requiredContent'],
  'Rejections & Fixes': ['programPolicies', 'eligibility', 'helpful'],
  'Policy & Account': ['programPolicies', 'adPlacement', 'invalidTraffic'],
  'Monetization': ['programPolicies', 'adPlacement', 'thresholds'],
  'Content & SEO': ['helpful', 'spam', 'essentials'],
  'Blogging Basics': ['essentials', 'eligibility', 'programPolicies'],
  'AI Tools': ['aiGuidance', 'spam', 'helpful'],
}

const BY_SLUG: Record<string, Key[]> = {
  'adsense-payment-methods': ['thresholds', 'timelines', 'w8ben'],
  'adsense-tax-information-explained': ['w8ben', 'timelines', 'thresholds'],
  'how-long-to-earn-100-on-adsense': ['thresholds', 'timelines', 'programPolicies'],
  'does-google-adsense-allow-ai-content': ['aiGuidance', 'spam', 'programPolicies'],
  'ai-content-detection': ['aiGuidance', 'helpful', 'spam'],
  'core-web-vitals-adsense': ['vitals', 'adPlacement'],
  'click-fraud-protection': ['invalidTraffic', 'adPlacement', 'programPolicies'],
  'adsense-account-disabled-appeal-guide': ['invalidTraffic', 'programPolicies'],
  'google-news-approval': ['newsPolicies', 'programPolicies'],
  'youtube-vs-adsense': ['ypp', 'thresholds'],
  'add-adsense-auto-ads-nextjs-react': ['adsTxt', 'publisherId', 'adPlacement'],
  'mandatory-pages-for-adsense-approval': ['requiredContent', 'consent', 'eligibility'],
  'adsense-policy-update-history': ['programPolicies', 'consent', 'spam'],
  'adsense-requirements-for-wordpress': ['eligibility', 'adsTxt', 'requiredContent'],
  'adsense-low-value-content-fix': ['programPolicies', 'helpful', 'eligibility'],
  'thin-content-guide': ['helpful', 'spam', 'programPolicies'],
  'domain-age-adsense': ['eligibility', 'spam'],
  'recover-hacked-account': ['programPolicies', 'invalidTraffic'],
  'minimum-traffic-for-adsense-approval': ['eligibility', 'invalidTraffic', 'programPolicies'],
}

/** "Official sources" list at the end of a post, so readers can check every rule at the source. */
export function Sources({ slug }: { slug: string }) {
  const post = POSTS.find((p) => p.slug === slug)
  if (!post) return null
  const keys = BY_SLUG[slug] ?? BY_CATEGORY[post.category]
  return (
    <section aria-labelledby="official-sources" className="container mx-auto max-w-4xl px-6 pb-10">
      <div className="rounded-lg border border-border bg-card px-5 py-5">
        <h2 id="official-sources" className="text-base font-semibold">Official sources</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Google updates these pages without notice. Check them for the current rules before acting on any guide.
        </p>
        <ul className="mt-3 space-y-2">
          {keys.map((k) => {
            const s = SRC[k]
            return (
              <li key={k} className="text-sm">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 font-medium text-primary hover:underline">
                  {s.title}
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                <span className="text-muted-foreground"> — {s.publisher}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
