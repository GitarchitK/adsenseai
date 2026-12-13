import type { ToolContent } from './types'
import { metaTags } from './meta-tags'
import { headingStructure, imageSeo, linkAnalyzer, readability } from './onpage'
import { brokenLinks, indexabilityContent, redirectChecker, robotsTxt, schemaValidator, securityHeaders, sitemapValidator } from './technical'
import { socialPreview } from './social'
import { aiVisibility, mobileFriendly, pageSpeed, pageWeight, seoAudit } from './phase2'
import { adsenseReadiness, aiMetaGenerator, competitorCompare, contentBriefContent, contentQuality, keywordAnalyzer } from './phase3'

/** Explainer content per tool slug. A live tool must have an entry here (checked in tests). */
export const TOOL_CONTENT: Record<string, ToolContent> = {
  'meta-tags': metaTags,
  'heading-structure': headingStructure,
  readability,
  'image-seo': imageSeo,
  'link-analyzer': linkAnalyzer,
  'robots-txt': robotsTxt,
  'sitemap-validator': sitemapValidator,
  'broken-links': brokenLinks,
  'redirect-checker': redirectChecker,
  indexability: indexabilityContent,
  'schema-validator': schemaValidator,
  'security-headers': securityHeaders,
  'social-preview': socialPreview,
  'seo-audit': seoAudit,
  'page-speed': pageSpeed,
  'mobile-friendly': mobileFriendly,
  'page-weight': pageWeight,
  'ai-visibility': aiVisibility,
  'adsense-readiness': adsenseReadiness,
  'content-quality': contentQuality,
  'keyword-analyzer': keywordAnalyzer,
  'ai-meta-generator': aiMetaGenerator,
  'content-brief': contentBriefContent,
  'competitor-compare': competitorCompare,
}
