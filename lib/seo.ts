import type { Metadata } from 'next'
import { POSTS, type Post } from '@/lib/posts'

export const SITE = {
  url: 'https://www.adsensechecker.in',
  name: 'AdSense Checker AI',
  description:
    'Independent guides on Google AdSense approval, policy compliance, and website monetization for publishers.',
  publisher: 'Navroll Studio',
  author: { name: 'Archit Karmakar', url: 'https://www.adsensechecker.in/about' },
  locale: 'en_US',
}

/** Titles longer than this skip the "| AdSense Checker AI" suffix so search results don't truncate them as much. */
const MAX_TITLE = 65

export function getPost(slug: string): Post {
  const post = POSTS.find((p) => p.slug === slug)
  if (!post) throw new Error(`No entry for "${slug}" in lib/posts.ts`)
  return post
}

export const postUrl = (slug: string) => `${SITE.url}/blog/${slug}`
export const postImage = (slug: string) => `${SITE.url}/og/${slug}`

function title(text: string): Metadata['title'] {
  return `${text} | ${SITE.name}`.length > MAX_TITLE ? { absolute: text } : text
}

/** Metadata for a blog post: title, description, canonical, Open Graph article tags and Twitter card. */
export function postMetadata(slug: string): Metadata {
  const post = getPost(slug)
  const url = postUrl(slug)
  const image = { url: postImage(slug), width: 1200, height: 630, alt: post.title }
  return {
    title: title(post.title),
    description: post.description,
    alternates: { canonical: url },
    authors: [{ name: SITE.author.name, url: SITE.author.url }],
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: post.description,
      siteName: SITE.name,
      locale: SITE.locale,
      publishedTime: post.published,
      modifiedTime: post.modified,
      authors: [SITE.author.url],
      section: post.category,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: [image.url],
    },
  }
}

/** Metadata for a non-article page. `path` starts with a slash, e.g. "/about". */
export function pageMetadata({ title: text, description, path }: { title: string; description: string; path: string }): Metadata {
  const url = `${SITE.url}${path === '/' ? '' : path}`
  const image = { url: `${SITE.url}/og-image.png`, width: 1200, height: 630, alt: SITE.name }
  return {
    title: path === '/' ? { absolute: text } : title(text),
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title: text, description, siteName: SITE.name, locale: SITE.locale, images: [image] },
    twitter: { card: 'summary_large_image', title: text, description, images: [image.url] },
  }
}

/** BlogPosting + BreadcrumbList structured data for a post. */
export function articleJsonLd(slug: string) {
  const post = getPost(slug)
  const url = postUrl(slug)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: post.title,
        description: post.description,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: postImage(slug),
        datePublished: post.published,
        dateModified: post.modified,
        articleSection: post.category,
        inLanguage: 'en',
        author: { '@type': 'Person', name: SITE.author.name, url: SITE.author.url },
        publisher: { '@id': `${SITE.url}/#org` },
        isPartOf: { '@id': `${SITE.url}/#blog` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE.url}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  }
}
